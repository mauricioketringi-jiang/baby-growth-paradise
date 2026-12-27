import requests,subprocess,imageio_ffmpeg
url='https://upload.wikimedia.org/wikipedia/commons/e/eb/Zh-%E9%BB%84%E9%B9%A4%E6%A5%BC%E9%80%81%E5%AD%9F%E6%B5%A9%E7%84%B6%E4%B9%8B%E5%B9%BF%E9%99%B5%28%E6%9D%8E%E7%99%BD%29.ogg'
a=requests.get(url,headers={'User-Agent':'BabyGrowthParadise/1.1 (https://github.com/mauricioketringi-jiang/baby-growth-paradise)'},timeout=30);print(a.status_code,len(a.content))
assert a.content.startswith(b'OggS')
open('../betty.ogg','wb').write(a.content)
subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-loglevel','error','-i','../betty.ogg','-b:a','96k','public/poem.mp3'],check=True)
