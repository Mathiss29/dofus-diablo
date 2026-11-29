"""Relevés officiels des récoltes (api.dofusdb.fr/recoltable) des cartes de trous/liste.json -> tools/contenu/recoltables_dofusdb.json.
Usage (racine du dépôt) : python3 tools/extraction/trous/releves.py"""
import json,urllib.request,urllib.parse,time
P='tools/contenu/recoltables_dofusdb.json'
rel=json.load(open(P)); L=json.load(open('tools/extraction/trous/liste.json'))
ids=[v[0] for v in L.values() if str(v[0]) not in rel['cartes']]
n=0
for i in range(0,len(ids),40):
    q='&'.join(f'id[$in][]={x}' for x in ids[i:i+40])+'&$limit=50'
    req=urllib.request.Request('https://api.dofusdb.fr/recoltable?'+q.replace('$','%24').replace('[','%5B').replace(']','%5D'),headers={'User-Agent':'Mozilla/5.0'})
    d=json.load(urllib.request.urlopen(req,timeout=30))
    for r in d['data']:
        rel['cartes'][str(r['id'])]={str(x['item']):x['quantity'] for x in r['quantities']}; n+=1
    time.sleep(0.3)
rel['_']=rel['_'].replace('reste de Pandala le 2026-11-29','reste de Pandala et trous de Cania, Otomaï, Moon, Koalaks et Abraknydes le 2026-11-29')
json.dump(rel,open(P,'w'),ensure_ascii=False,separators=(',',':'))
print(n,'cartes relevées sur',len(ids))
