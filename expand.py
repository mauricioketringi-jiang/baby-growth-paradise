import json,pathlib
for p in pathlib.Path('src/data/activities').glob('*.json'):
 a=json.loads(p.read_text(encoding='utf-8-sig'))
 m=a['material']
 a['space']='封闭平坦户外场地' if a['scene']==['outdoor'] else '清空障碍的防滑活动区，留出数步距离' if a['domain']=='大运动' else '安静地垫或稳固低桌旁，成人伸手可及'
 a['prepMinutes']=1 if m=='无' else 3 if '和' in m or '与' in m else 2
 a['alternative']='无需额外材料，用身体动作示范' if m=='无' else '可换用同用途、同尺寸且完好的适龄用品，缺少时只做动作示范'
 for word,alt in [('球','轻质大布球'),('布熊','无可脱落装饰的大布偶'),('方巾','干净柔软的小毛巾'),('积木','一体式大号软方块'),('书','圆角布书'),('玩具车','完整无小件的大号软车'),('杯','无锐边可嵌套的宽口塑料碗'),('靠垫','轻薄小抱枕'),('上衣','宽松开衫'),('袜','同尺码的干净棉袜'),('照片','家长手绘家庭画'),('蜡笔','完整适龄粗杆画棒')]:
  if word in m:a['alternative']='将'+word+'换成'+alt+'，其余材料照常准备';break
 a['stop']={'大运动':'步子不稳、明显疲倦或想坐下就休息','语言启蒙':'不再回应、转头或表示拒绝就结束','精细动作':'揉手、频繁掉落或把材料放到嘴边时收起','认知启蒙':'反复推开材料或显得烦躁时停止提问','社交情绪':'退缩或情绪升高时停下陪伴','生活自理':'孩子抗拒时由成人温和接手'}[a['domain']]
 p.write_text(json.dumps(a,ensure_ascii=False,indent=2),encoding='utf8')
