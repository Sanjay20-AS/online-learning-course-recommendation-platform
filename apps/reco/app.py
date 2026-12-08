from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import Any
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

app = FastAPI(title="LearnHub Recommendation API", version="1.0.0")
courses = pd.DataFrame(columns=["id", "title", "description", "tags", "skills"])
events = pd.DataFrame(columns=["user_id", "course_id", "event", "ts"])
vectorizer = None
matrix = None

class LoadPayload(BaseModel):
    courses: list[dict[str, Any]]
    events: list[dict[str, Any]] = []

@app.get('/health')
def health(): return {"status":"ok", "courses":len(courses), "events":len(events)}

@app.post('/_load')
def load(payload: LoadPayload):
    global courses, events, vectorizer, matrix
    courses = pd.DataFrame(payload.courses)
    events = pd.DataFrame(payload.events)
    if courses.empty:
        vectorizer, matrix = None, None
    else:
        for col in ['title','description','tags','skills']:
            if col not in courses: courses[col] = ''
        corpus = (courses.title.fillna('')+' '+courses.description.fillna('')+' '+courses.tags.apply(lambda x:' '.join(x) if isinstance(x,list) else str(x))+' '+courses.skills.apply(lambda x:' '.join(x) if isinstance(x,list) else str(x)))
        vectorizer = TfidfVectorizer(max_features=12000, ngram_range=(1,2), stop_words='english')
        matrix = vectorizer.fit_transform(corpus)
    return {"ok":True,"courses":len(courses),"events":len(events)}

def similar_ids(course_id: str, k: int):
    if courses.empty or matrix is None: return []
    matches = courses.index[courses.id.astype(str)==str(course_id)].tolist()
    if not matches: raise HTTPException(404, 'Course not found in recommendation index')
    idx=matches[0]
    sims=cosine_similarity(matrix[idx],matrix).ravel()
    order=sims.argsort()[::-1]
    return [str(courses.iloc[i].id) for i in order if i!=idx][:k]

@app.get('/recommend/similar')
def recommend_similar(course_id: str, k: int=8): return {"items":similar_ids(course_id,max(1,min(k,50)))}

@app.get('/recommend/user')
def recommend_user(user_id: str, k: int=8):
    k=max(1,min(k,50))
    if courses.empty: return {"items":[]}
    history=[]
    if not events.empty and 'user_id' in events:
        history=events.loc[events.user_id.astype(str)==str(user_id),'course_id'].astype(str).unique().tolist()
    if not history:
        if not events.empty and 'course_id' in events:
            popular=events.course_id.astype(str).value_counts().index.tolist()
        else: popular=[]
        ordered=popular+[str(x) for x in courses.id.tolist() if str(x) not in popular]
        return {"items":[x for x in ordered if x not in history][:k],"strategy":"popular-plus-content-cold-start"}
    scores={}
    # Co-enrollment / co-interaction candidate score from users with overlapping history.
    if not events.empty and {'user_id','course_id'}.issubset(events.columns):
        other_users=events[events.course_id.astype(str).isin(history)].user_id.astype(str).unique()
        peer_events=events[events.user_id.astype(str).isin(other_users)]
        for cid,count in peer_events.course_id.astype(str).value_counts().items():
            if cid not in history: scores[cid]=scores.get(cid,0)+float(count)*1.5
    # Content similarity contributes to the hybrid ranking.
    for cid in history:
        try:
            for rank, rec in enumerate(similar_ids(cid, min(30,len(courses))), start=1): scores[rec]=scores.get(rec,0)+1.0/(rank**0.5)
        except HTTPException: pass
    ranked=sorted(scores, key=scores.get, reverse=True)
    for cid in courses.id.astype(str):
        if cid not in history and cid not in ranked: ranked.append(cid)
    return {"items":ranked[:k],"strategy":"hybrid-cointeraction-tfidf"}

@app.post('/recommend/skillgap')
def skill_gap(payload: dict):
    target=set(payload.get('target_skills',[])); owned=set(payload.get('user_skills',[])); missing=target-owned
    if courses.empty or not missing: return {"missing_skills":sorted(missing),"items":[]}
    scored=[]
    for _, row in courses.iterrows():
        skills=set(row.get('skills',[]) if isinstance(row.get('skills',[]),list) else [])
        tags=set(row.get('tags',[]) if isinstance(row.get('tags',[]),list) else [])
        overlap=missing & (skills|tags)
        if overlap: scored.append((len(overlap),str(row.id)))
    scored.sort(reverse=True)
    return {"missing_skills":sorted(missing),"items":[cid for _,cid in scored[:10]]}
