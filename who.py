import requests,re,openpyxl,json,io,concurrent.futures
def fetch(u):
 urls=re.findall(r'href="([^"]*years_zscores.xlsx[^"]*)',requests.get(u,timeout=70).text)
 out={}
 for link in set(urls):
  if '0-to-2' in link: continue
  rows=list(openpyxl.load_workbook(io.BytesIO(requests.get(link,timeout=90).content),data_only=True).active.values)
  print(rows[:2])
  out['女' if 'girls' in link else '男']={'url':link,'m':[r[2] for r in rows[1:] if 24<=r[0]<=36]}
 return out
json.dump(list(concurrent.futures.ThreadPoolExecutor().map(fetch,["https://www.who.int/tools/child-growth-standards/standards/length-height-for-age","https://www.who.int/tools/child-growth-standards/standards/weight-for-age"])),open('src/who.json','w'))
