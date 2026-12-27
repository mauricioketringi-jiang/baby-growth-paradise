import requests,io,json,re,openpyxl,concurrent.futures
urls=["https://www.who.int/toolkits/child-growth-standards/standards/length-height-for-age","https://www.who.int/toolkits/child-growth-standards/standards/weight-for-age","https://www.cdc.gov/act-early/milestones/2-years.html","https://www.cdc.gov/act-early/milestones/30-months.html","https://www.cdc.gov/act-early/milestones/3-years.html","https://www.who.int/toolkits/child-growth-standards/standards/body-mass-index-for-age-bmi-for-age","https://www.gov.uk/government/publications/composition-of-foods-integrated-dataset-cofid","https://www.nhs.uk/baby/weaning-and-feeding/childrens-food-safety-and-hygiene/","https://www.nhs.uk/baby/weaning-and-feeding/food-allergies-in-babies-and-young-children/","https://www.foodsafety.gov/food-safety-charts/safe-minimum-internal-temperatures"]
def fetch(i):
 links=re.findall('href="([^"]*xlsx[^"]*)',requests.get(urls[i],timeout=60).text)
 if i==6:
  print(links[:2]);open('../foods.xlsx','wb').write(requests.get(links[0],timeout=90).content);return
 out={}
 for link in set(links):
  if not re.search('(0-to-5|2-to-5)-years_zscores.xlsx',link):continue
  rows=list(openpyxl.load_workbook(io.BytesIO(requests.get(link,timeout=60).content),data_only=True).active.values)
  out['女' if 'girls' in link else '男']={'url':link,'rows':[r[:4] for r in rows[1:] if 24<=r[0]<=36]}
 print(i,len(out),[v['rows'][0] for v in out.values()])
 if len(out)<2:print(links[:5])
 return out
data=list(concurrent.futures.ThreadPoolExecutor().map(fetch,[0,1,5]))
json.dump(data[:3],open('src/data/lms.json','w'))

