import urllib.request,urllib.parse,json,concurrent.futures,datetime
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*args): return None
opener=urllib.request.build_opener(NoRedirect)
ids='Ge Ex Le Nu Dt Jos Jdg Ru 1Sa 2Sa 1Ki 2Ki 1Ch 2Ch Ezr Ne Es Job Ps Pr Ec So Is Je La Eze Da Ho Joe Am Ob Jon Mic Na Hab Zep Hag Zec Mal Mt Mk Lk Jn Ac Ro 1Co 2Co Ga Eph Php Col 1Th 2Th 1Ti 2Ti Tt Phm Heb Jas 1Pe 2Pe 1Jn 2Jn 3Jn Jud Re'.split()
urls=['https://ref.ly/'+b+'1.1' for b in ids]+['https://ref.ly/logosref/Bible.Re2.1','https://ref.ly/logosref/Bible.Re2.1-3.5','https://ref.ly/logosref/Bible.Ps23','https://ref.ly/logosres/rvr60?ref=Bible.Jn3.16','https://ref.ly/logosres/esv?ref=BibleESV.Jn3.16','https://ref.ly/logosres/not-a-real-resource?ref=Bible.Jn3.16']
def check(url):
 try:
  try:r=opener.open(urllib.request.Request(url,headers={'User-Agent':'BibleToLogosTest/0.1'}),timeout=20)
  except urllib.error.HTTPError as e:r=e
  return {'url':url,'status':r.code,'location':r.headers.get('location','')}
 except Exception as e:return {'url':url,'error':str(e)}
with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:results=list(pool.map(check,urls))
json.dump({'checkedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'note':'Redirect checks do not prove passage/resource rendering in an authenticated app. The intentionally nonexistent resource is a control.','results':results},open('evidence/http-link-checks.json','w'),indent=2)
print(json.dumps({'total':len(results),'redirects':sum(r.get('status') in [301,302,303,307,308] for r in results),'errors':[r for r in results if 'error' in r],'sample':results[-6:]},indent=2))
