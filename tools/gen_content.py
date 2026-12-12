# Generates the "new ideas" bank: content/*.json + content/index.json
import json, os
OUT = os.path.join(os.path.dirname(__file__), "..", "content"); os.makedirs(OUT, exist_ok=True)
index = []

# ======================= SONGS (song07+) =======================
SONGS = [
 dict(n=7, title="पहली बारिश", en="Pehli Baarish", mood="love", gender="male", bpm=84, key="D major",
  cap="Hindi romantic acoustic pop, warm soft male vocals, fingerpicked acoustic guitar, light shaker, soft piano, rain ambience, sweet monsoon love song",
  img=["Monsoon rain India street", "Umbrella rain", "Rain drops leaves", "Couple umbrella rain"],
  parts=[("Chorus", ["पहली बारिश में, तू जो मिली", "भीगी सी शाम, फिर से खिली", "एक ही छतरी, दो दिल चले", "बूँदों ने कहा, अब हम मिले"]),
         ("Verse", ["बस स्टॉप पे, रुकी थी तू", "बालों से टपकी, हल्की सी बू", "मैंने कहा कुछ, तू मुस्काई", "बादल ने भी, ताली बजाई"]),
         ("Chorus", ["पहली बारिश में, तू जो मिली", "भीगी सी शाम, फिर से खिली", "एक ही छतरी, दो दिल चले", "बूँदों ने कहा, अब हम मिले"])],
  hl="बारिश", cta="बारिश में किसके साथ भीगना है? टैग करो"),
 dict(n=8, title="टूटे वादे", en="Toote Vaade", mood="sad", gender="female", bpm=68, key="E minor",
  cap="Hindi sad ballad, emotional breathy female vocals, soft piano, cello, slow strings, heartbreak, intimate, cinematic reverb",
  img=["Broken glass", "Woman window rain", "Empty bench park autumn", "Candle dark"],
  parts=[("Chorus", ["टूटे वादे, बिखरी सी रात", "अधूरी रह गई, अपनी बात", "तू कहता था, साथ रहेंगे", "अब ये आँसू, किससे कहेंगे"]),
         ("Verse", ["तेरी चिट्ठी, अब भी रखी", "हर लाइन में, तेरी हँसी", "मैंने सँभाला, हर इक पल", "तूने भुलाया, कैसे कल"]),
         ("Chorus", ["टूटे वादे, बिखरी सी रात", "अधूरी रह गई, अपनी बात", "तू कहता था, साथ रहेंगे", "अब ये आँसू, किससे कहेंगे"])],
  hl="वादे", cta="कोई वादा जो टूटा? एक शब्द में लिखो"),
 dict(n=9, title="पापा", en="Papa", mood="maa", gender="male", bpm=74, key="G major",
  cap="Hindi emotional acoustic ballad about father, warm gentle male vocals, acoustic guitar, soft bansuri flute, light strings, heartfelt, tender",
  img=["Father son walking", "Old bicycle India", "Father hands", "Indian village sunset"],
  parts=[("Chorus", ["पापा तू चुप है, पर सब जानता है", "मेरी हर ख़्वाहिश, पहचानता है", "अपने जूते, फटे रहने दिए", "मेरे सपने, नए कर दिए"]),
         ("Verse", ["कंधे पे बिठा के, मेला दिखाया", "ख़ुद थका पर, मुझे ना जताया", "डाँटा भी तो, फ़िक्र छुपी थी", "तेरी हर बात में, दुआ बसी थी"]),
         ("Chorus", ["पापा तू चुप है, पर सब जानता है", "मेरी हर ख़्वाहिश, पहचानता है", "अपने जूते, फटे रहने दिए", "मेरे सपने, नए कर दिए"])],
  hl="पापा", cta="पापा के लिए एक शब्द लिखो"),
 dict(n=10, title="कैंटीन वाले दिन", en="Canteen Wale Din", mood="dosti", gender="male", bpm=108, key="A major",
  cap="Hindi upbeat nostalgic college pop, cheerful male vocals, strummed acoustic guitar, claps, bright drums, ukulele, group vocals in chorus, feel-good",
  img=["College campus India", "Friends laughing", "Tea glasses", "Old motorcycle India"],
  parts=[("Chorus", ["वो कैंटीन वाले दिन, वो यारों की टोली", "आधी-आधी चाय, पूरी-पूरी बोली", "बंक मारी क्लासें, किस्से हज़ार", "लौटा दे कोई, वो साल यार"]),
         ("Verse", ["लास्ट बेंच पे, अपना राज", "प्रॉक्सी लगाना, सबसे बड़ा काज", "एग्ज़ाम की रात, एक ही किताब", "फिर भी सपने, सबके नवाब"]),
         ("Chorus", ["वो कैंटीन वाले दिन, वो यारों की टोली", "आधी-आधी चाय, पूरी-पूरी बोली", "बंक मारी क्लासें, किस्से हज़ार", "लौटा दे कोई, वो साल यार"])],
  hl="यारों", cta="अपनी कॉलेज गैंग को टैग करो"),
 dict(n=11, title="अपना टाइम", en="Apna Time", mood="zindagi", gender="male", bpm=96, key="C minor",
  cap="Hindi motivational cinematic pop rock, strong confident male vocals, piano, big drums, electric guitar, rising strings, anthemic uplifting chorus",
  img=["Sunrise mountain", "Runner road", "Stadium lights", "City skyline sunrise"],
  parts=[("Chorus", ["रुक मत, झुक मत, अपना टाइम आएगा", "जो आज हँसा, वो कल ताली बजाएगा", "पसीना बोलेगा, शोर नहीं", "मंज़िल तेरी है, कोई और नहीं"]),
         ("Verse", ["सुबह चार बजे, अलार्म की आवाज़", "थकी हुई आँखें, फिर भी है नाज़", "हर ना को सुन के, हाँ बनाया", "गिर-गिर के मैंने, चलना सिखाया"]),
         ("Chorus", ["रुक मत, झुक मत, अपना टाइम आएगा", "जो आज हँसा, वो कल ताली बजाएगा", "पसीना बोलेगा, शोर नहीं", "मंज़िल तेरी है, कोई और नहीं"])],
  hl="टाइम", cta="आपका सपना? एक शब्द में लिखो"),
 dict(n=12, title="गाँव की गलियाँ", en="Gaon Ki Galiyan", mood="yaad", gender="female", bpm=78, key="F major",
  cap="Hindi nostalgic folk lofi, soft warm female vocals, sitar touches, lofi drums, bansuri, gentle harmonium, village evening ambience, mellow",
  img=["Indian village road", "Mustard field", "Village well India", "Banyan tree"],
  parts=[("Chorus", ["गाँव की गलियाँ, बुलाती हैं", "कच्ची सी यादें, सताती हैं", "शहर में सब है, पर वो बात नहीं", "मिट्टी की ख़ुशबू, साथ नहीं"]),
         ("Verse", ["पीपल की छाँव, दादी की कहानी", "कुएँ का पानी, बारिश सुहानी", "सरसों के खेत, पीली सी धूप", "हर चेहरे में, अपना ही रूप"]),
         ("Chorus", ["गाँव की गलियाँ, बुलाती हैं", "कच्ची सी यादें, सताती हैं", "शहर में सब है, पर वो बात नहीं", "मिट्टी की ख़ुशबू, साथ नहीं"])],
  hl="गाँव", cta="आपका गाँव कहाँ है? कमेंट करो"),
]
for s in SONGS:
    lyr = "[Intro]\n\n" + "\n\n".join(f"[{p}]\n" + "\n".join(ls) for p, ls in s["parts"]) + "\n\n[Outro]"
    lines = [{"hi": l, "sec": p, "img": si % len(s["img"])} for si, (p, ls) in enumerate(s["parts"]) for l in ls]
    f = f"song{s['n']:02d}.json"
    cfg = {"title": f"🎵 Song {s['n']}: {s['en']} ({s['title']})", "style": "song", "mood": s["mood"], "gender": s["gender"],
           "fileName": f"song-{s['n']:02d}-{s['en'].lower().replace(' ', '-')}", "songTitle": s["title"], "songEn": s["en"],
           "takhallus": "Kya Scene Hai? · Original Song", "bpm": s["bpm"], "key": s["key"], "duration": 60, "lang": "hi",
           "caption": s["cap"] + f", {s['bpm']} BPM, {s['key']}", "lyrics": lyr, "lines": lines, "hl": s["hl"],
           "img": ["commons:" + q for q in s["img"]], "cta": s["cta"], "scenes": []}
    json.dump(cfg, open(os.path.join(OUT, f), "w"), ensure_ascii=False, indent=1)
    index.append({"file": f, "type": "song", "title": cfg["title"]})

# ======================= SHAYARI (sh07+) =======================
def V(n, slug, title, mood, gender, scenes, tag):
    return {"title": f"Shayari {n:02d}: {title}", "fileName": f"shayari-{n:02d}-{slug}", "style": "cinematic", "mood": mood, "gender": gender,
            "takhallus": "Kya Scene Hai?", "edgeRate": -10 if gender == "male" else -8, "edgePitchM": -3, "edgePitchF": 0, "scenes": scenes, "tag": tag}
def H(img, tag, text, ro, tts): return {"type": "cHook", "img": img, "data": {"tag": tag, "text": text, "ro": ro}, "tts": tts, "caption": ro, "pause": 0.6}
def M(img, lines, tts, pause=0.9): return {"type": "cSher", "img": img, "data": {"lines": [{"hi": a, "ro": b, "hl": c} for a, b, c in lines]}, "tts": tts, "caption": lines[-1][1], "pause": pause}
def O(img, big, sub, tts): return {"type": "cOutro", "img": img, "data": {"big": big, "sub": sub}, "tts": tts, "caption": big, "pause": 1.0}
def shayari(n, slug, title, mood, gender, tag, hook, a, b, c, d, imgs, outro):
    (hi_, hiro, htts) = hook
    return V(n, slug, title, mood, gender, [
        H(imgs[0], tag.title(), hi_, hiro, htts),
        M(imgs[1], [a[:3]], a[3]), M(imgs[2], [a[:3], b[:3]], b[3], 1.3),
        M(imgs[3], [c[:3]], c[3]), M(imgs[4], [c[:3], d[:3]], d[3], 1.4),
        O([imgs[0][0]], outro[0], outro[1], outro[2])], "#" + tag + "shayari")

SH = [
 shayari(7, "khamoshi", "Khamoshi bol gayi", "sad", "male", "dard",
  ("जो कहना था, वो कभी कह ही नहीं पाए?", "Jo kehna tha, wo kabhi keh hi nahi paaye?", "जो कहना था... वो कभी कह ही नहीं पाए?"),
  ("लफ़्ज़ों से ज़्यादा, ख़ामोशी बोल गई,", "Lafzon se zyada, khaamoshi bol gayi,", "ख़ामोशी", "लफ़्ज़ों से ज़्यादा... ख़ामोशी बोल गई,"),
  ("वो आँख मिला कर, सब कुछ तोल गई।", "Wo aankh mila kar, sab kuch tol gayi.", "तोल", "वो आँख मिला कर... सब कुछ तोल गई।"),
  ("हम सोचते रहे, कल बात कर लेंगे,", "Hum sochte rahe, kal baat kar lenge,", "कल", "हम सोचते रहे... कल बात कर लेंगे,"),
  ("और ज़िंदगी, चुपचाप दरवाज़ा खोल गई।", "Aur zindagi, chupchaap darwaaza khol gayi.", "दरवाज़ा", "और ज़िंदगी... चुपचाप दरवाज़ा खोल गई।"),
  [["commons:man alone window night", "commons:dark room window"], ["commons:eyes close up", "commons:candle dark"], ["commons:empty chair", "commons:rain window night"],
   ["commons:clock wall", "commons:calendar"], ["commons:open door light", "commons:door dark corridor"]],
  ("कौन सी बात अधूरी रह गई? 👇", "Comment mein bas ek line likho", "कौन सी बात अधूरी रह गई? कमेंट में बस एक लाइन लिखो।")),
 shayari(8, "intezaar", "Tera intezaar", "love", "female", "mohabbat",
  ("किसी का इंतज़ार भी, मीठा लगता है?", "Kisi ka intezaar bhi, meetha lagta hai?", "किसी का इंतज़ार भी... मीठा लगता है?"),
  ("तेरे आने की ख़बर से, घर सजा लेती हूँ,", "Tere aane ki khabar se, ghar saja leti hoon,", "सजा", "तेरे आने की ख़बर से... घर सजा लेती हूँ,"),
  ("आईने को भी, दो बार मना लेती हूँ।", "Aaine ko bhi, do baar mana leti hoon.", "आईने", "आईने को भी... दो बार मना लेती हूँ।"),
  ("तू देर से आए, तो शिकायत नहीं करती,", "Tu der se aaye, toh shikaayat nahi karti,", "शिकायत", "तू देर से आए... तो शिकायत नहीं करती,"),
  ("बस चाय को, फिर से गर्म कर लेती हूँ।", "Bas chai ko, phir se garam kar leti hoon.", "चाय", "बस चाय को... फिर से गर्म कर लेती हूँ।"),
  [["commons:woman waiting window", "commons:evening window flowers"], ["commons:flowers vase home", "commons:fairy lights room"], ["commons:mirror vintage", "commons:bangles"],
   ["commons:wall clock", "commons:door evening"], ["commons:cup of tea", "commons:kettle stove"]],
  ("किसका इंतज़ार है? 💌", "Tag karo, jiske liye chai garam hoti hai", "किसका इंतज़ार है? उसे टैग करो, जिसके लिए चाय गर्म होती है।")),
 shayari(9, "papa", "Papa ki khamoshi", "maa", "male", "papa",
  ("पापा ने कभी कहा, कि वो भी डरते हैं?", "Papa ne kabhi kaha, ki wo bhi darte hain?", "पापा ने कभी कहा... कि वो भी डरते हैं?"),
  ("अपनी ज़रूरतें, कल पे टालते रहे,", "Apni zarooratein, kal pe taalte rahe,", "कल", "अपनी ज़रूरतें... कल पे टालते रहे,"),
  ("हमारे हर शौक़ को, आज में पालते रहे।", "Hamaare har shauq ko, aaj mein paalte rahe.", "शौक़", "हमारे हर शौक़ को... आज में पालते रहे।"),
  ("घर की हर छत, उनके कंधों पे टिकी थी,", "Ghar ki har chhat, unke kandhon pe tiki thi,", "कंधों", "घर की हर छत... उनके कंधों पे टिकी थी,"),
  ("और वो मुस्कुरा के, हर बोझ सँभालते रहे।", "Aur wo muskura ke, har bojh sambhaalte rahe.", "मुस्कुरा", "और वो मुस्कुरा के... हर बोझ सँभालते रहे।"),
  [["commons:father son silhouette", "commons:old man portrait India"], ["commons:old shoes", "commons:worn leather wallet"], ["commons:child bicycle", "commons:toy shop India"],
   ["commons:house roof India", "commons:man carrying load"], ["commons:old man smiling", "commons:father hands child"]],
  ("पापा के लिए एक शब्द 👇", "Comment mein likho", "पापा के लिए एक शब्द, कमेंट में लिखो।")),
 shayari(10, "yaar", "Yaar ki daleel", "dosti", "male", "dosti",
  ("दोस्त वो, जो बिना पूछे समझ जाए?", "Dost wo, jo bina pooche samajh jaaye?", "दोस्त वो... जो बिना पूछे समझ जाए?"),
  ("हर ग़लती पे, मेरी ही वकालत की उसने,", "Har galti pe, meri hi vakaalat ki usne,", "वकालत", "हर ग़लती पे... मेरी ही वकालत की उसने,"),
  ("ज़माने से लड़ कर, मेरी हिफ़ाज़त की उसने।", "Zamaane se lad kar, meri hifaazat ki usne.", "हिफ़ाज़त", "ज़माने से लड़ कर... मेरी हिफ़ाज़त की उसने।"),
  ("अकेले में मगर, सीधी सुनाई मुझको,", "Akele mein magar, seedhi sunaai mujhko,", "सुनाई", "अकेले में मगर... सीधी सुनाई मुझको,"),
  ("यूँ दोस्ती में भी, इबादत की उसने।", "Yoon dosti mein bhi, ibaadat ki usne.", "इबादत", "यूँ दोस्ती में भी... इबादत की उसने।"),
  [["commons:two friends laughing", "commons:friends sunset"], ["commons:friends arguing", "commons:college students India"], ["commons:hand on shoulder", "commons:friends walking"],
   ["commons:two men talking bench", "commons:tea stall night"], ["commons:friends hug", "commons:temple lamps evening"]],
  ("उस यार को टैग करो 🤝", "Jo sabke saamne saath, akele mein seedha", "उस यार को टैग करो, जो सबके सामने साथ, और अकेले में सीधा बोलता है।")),
 shayari(11, "safar", "Safar abhi baaki", "zindagi", "male", "zindagi",
  ("हार मान लूँ... या एक बार और?", "Haar maan loon... ya ek baar aur?", "हार मान लूँ... या एक बार और?"),
  ("गिरा हूँ, पर अभी मिट्टी में मिला नहीं,", "Gira hoon, par abhi mitti mein mila nahi,", "मिट्टी", "गिरा हूँ... पर अभी मिट्टी में मिला नहीं,"),
  ("थका हूँ, पर अब तक मैं हिला नहीं।", "Thaka hoon, par ab tak main hila nahi.", "हिला", "थका हूँ... पर अब तक मैं हिला नहीं।"),
  ("लोग कहते हैं, क़िस्मत में नहीं लिखा,", "Log kehte hain, qismat mein nahi likha,", "क़िस्मत", "लोग कहते हैं... क़िस्मत में नहीं लिखा,"),
  ("मैं कहता हूँ, अभी मैंने क़लम उठाया नहीं।", "Main kehta hoon, abhi maine qalam uthaya nahi.", "क़लम", "मैं कहता हूँ... अभी मैंने क़लम उठाया नहीं।"),
  [["commons:mountain path", "commons:lonely road mountains"], ["commons:runner fallen", "commons:dust road India"], ["commons:tree in storm", "commons:lone tree field"],
   ["commons:crowd street India", "commons:palm reading"], ["commons:fountain pen writing", "commons:sunrise mountains"]],
  ("एक शब्द में, आपकी ज़िद? 🔥", "Comment karo", "एक शब्द में आपकी ज़िद क्या है? कमेंट करो।")),
 shayari(12, "purane-khat", "Purane khat", "yaad", "female", "yaad",
  ("कुछ चीज़ें फेंकी नहीं जातीं... बस छुपा दी जाती हैं।", "Kuch cheezein phenki nahi jaatin... bas chhupa di jaati hain.", "कुछ चीज़ें फेंकी नहीं जातीं... बस छुपा दी जाती हैं।"),
  ("अलमारी के कोने में, तेरे ख़त रखे हैं,", "Almaari ke kone mein, tere khat rakhe hain,", "ख़त", "अलमारी के कोने में... तेरे ख़त रखे हैं,"),
  ("सूखे गुलाब भी, उसी हालत में रखे हैं।", "Sookhe gulaab bhi, usi haalat mein rakhe hain.", "गुलाब", "सूखे गुलाब भी... उसी हालत में रखे हैं।"),
  ("सबने कहा, अब तो आगे बढ़ जाओ,", "Sabne kaha, ab toh aage badh jaao,", "आगे", "सबने कहा... अब तो आगे बढ़ जाओ,"),
  ("हमने कदम बढ़ाए, पर दिल वहीं रखे हैं।", "Humne kadam badhaaye, par dil wahin rakhe hain.", "दिल", "हमने कदम बढ़ाए... पर दिल वहीं रखे हैं।"),
  [["commons:old letters", "commons:vintage letters"], ["commons:wooden cupboard", "commons:old trunk box"], ["commons:dried rose", "commons:pressed flowers book"],
   ["commons:road walking away", "commons:footsteps sand"], ["commons:window rain evening", "commons:old letters ribbon"]],
  ("आपने क्या संभाल के रखा है? 💌", "Comment mein likho", "आपने किसकी कौन सी चीज़ संभाल के रखी है? कमेंट में लिखो।")),
]
for k, v in enumerate(SH):
    f = f"sh{7 + k:02d}.json"; json.dump(v, open(os.path.join(OUT, f), "w"), ensure_ascii=False, indent=1)
    index.append({"file": f, "type": "shayari", "title": v["title"]})

# ======================= OTHER: Case Studies 16+ =======================
def C(n, slug, title, scenes): return {"title": f"Case Study {n:02d}: {title}", "fileName": f"case-study-{n:02d}-{slug}", "gapSec": 0.25, "kokoroSpeed": 1.12, "fx3d": True, "scenes": scenes}
def CT(img, n, l1, l2, l3, tts, cap): return {"type": "storyTitle", "light": True, "img": img, "data": {"ep": f"CASE {n:02d}", "series": "CASE STUDY ANALYSIS", "l1": l1, "l2": l2, "l3": l3}, "tts": tts, "caption": cap}
def S(img, year, head, sub, tts, cap):
    d = {"head": head, "hl": True}
    if year: d["year"] = year
    if sub: d["sub"] = sub
    return {"type": "story", "light": True, "img": img, "data": d, "tts": tts, "caption": cap}
def P(img, title, items, tts, cap): return {"type": "points", "img": img, "data": {"title": title, "items": items}, "tts": tts, "caption": cap}
def CTA(img, tts, cap): return {"type": "cta", "img": img, "data": {"t1": "Aisi kahaniyan", "t2": "ROZ NAYI", "t3": "Case Study Series", "btn": "FOLLOW KARO", "sub": "Comment: aapka sabak?"}, "tts": tts, "caption": cap}

CS = [
 C(16, "nokia", "Nokia: Raja se Rank tak", [
  CT(["wiki:Nokia", "commons:Nokia 1100"], 16, "Har jeb mein tha...", "PHIR GAYAB!", "Nokia ki kahani",
     "एक वक़्त था, जब लगभग हर जेब में नोकिया था। फिर कुछ ही सालों में, वो रेस से बाहर हो गया। क्यों?",
     "Ek waqt tha, jab lagbhag har jeb mein Nokia tha. Phir kuch hi saalon mein, wo race se bahar ho gaya. Kyun?"),
  S(["commons:Nokia 3310", "commons:Nokia 1100"], "2000s", "Duniya ka No.1 phone brand", "Mazboot phone, lambi battery",
     "दो हज़ार के दशक में नोकिया दुनिया का सबसे बड़ा फ़ोन ब्रांड था। मज़बूत फ़ोन, लंबी बैटरी, और भरोसा।",
     "2000 ke dashak mein Nokia duniya ka sabse bada phone brand tha. Mazboot phone, lambi battery, aur bharosa."),
  S(["wiki:IPhone (1st generation)", "commons:Touchscreen smartphone"], "2007", "iPhone aaya", "Phone ab computer ban gaya",
     "दो हज़ार सात में आईफ़ोन आया। अब फ़ोन सिर्फ़ बात करने का नहीं, एक छोटा कंप्यूटर बन गया था।",
     "2007 mein iPhone aaya. Ab phone sirf baat karne ka nahi, ek chhota computer ban gaya tha."),
  S(["wiki:Symbian", "commons:Nokia N95"], "GALTI", "Symbian par atke rahe", "Apps aur touch ko der se samjha",
     "नोकिया अपने पुराने सिम्बियन सिस्टम पर अटका रहा। ऐप्स और टचस्क्रीन की दुनिया को उसने देर से समझा।",
     "Nokia apne purane Symbian system par atka raha. Apps aur touchscreen ki duniya ko usne der se samjha."),
  S(["wiki:Microsoft", "commons:Nokia Lumia"], "2013", "Phone business Microsoft ko bika", "Market leader se peeche",
     "दो हज़ार तेरह में, नोकिया ने अपना फ़ोन बिज़नेस माइक्रोसॉफ़्ट को बेच दिया।",
     "2013 mein, Nokia ne apna phone business Microsoft ko bech diya."),
  P(["wiki:Nokia", "commons:Smartphones"], "Sabak", [["Success", "Aankhen band kar deti hai"], ["Customer", "Badal raha tha"], ["Speed", "Der = haar"]],
     "सबक़: कामयाबी कभी-कभी आँखें बंद कर देती है। ग्राहक बदल रहा हो, तो आपको उससे पहले बदलना होगा।",
     "Sabak: kaamyaabi kabhi-kabhi aankhen band kar deti hai. Graahak badal raha ho, toh aapko usse pehle badalna hoga."),
  CTA(["commons:Nokia 3310"], "आपका पहला फ़ोन कौन सा था? कमेंट करो, और ऐसी कहानियों के लिए फ़ॉलो करो।",
      "Aapka pehla phone kaun sa tha? Comment karo, aur aisi kahaniyon ke liye follow karo."),
 ]),
 C(17, "amul", "Amul: Kisanon ki Taqat", [
  CT(["wiki:Amul", "commons:Amul butter"], 17, "Doodh bechne wale kisan", "MALIK BAN GAYE!", "Amul ki kahani",
     "गुजरात के छोटे किसानों ने मिलकर, भारत का सबसे बड़ा फ़ूड ब्रांड कैसे बना दिया?",
     "Gujarat ke chhote kisanon ne milkar, Bharat ka sabse bada food brand kaise bana diya?"),
  S(["wiki:Anand, Gujarat", "commons:Cows India"], "1946", "Anand, Gujarat", "Kisan bichauliyon se pareshaan",
     "उन्नीस सौ छियालीस में, आनंद के किसान बिचौलियों से परेशान थे। दूध उनका, पर मुनाफ़ा किसी और का।",
     "1946 mein, Anand ke kisan bichauliyon se pareshaan the. Doodh unka, par munaafa kisi aur ka."),
  S(["wiki:Verghese Kurien", "commons:Dairy cooperative India"], "COOPERATIVE", "Kisanon ki apni sanstha", "Verghese Kurien ne system banaya",
     "किसानों ने अपनी सहकारी संस्था बनाई। फिर डॉक्टर वर्गीज़ कुरियन ने इसे मज़बूत सिस्टम में बदला।",
     "Kisanon ne apni sahkari sanstha banayi. Phir Doctor Verghese Kurien ne ise mazboot system mein badla."),
  S(["wiki:Operation Flood", "commons:Milk cans India"], "1970", "Operation Flood", "Bharat duniya ka sabse bada doodh utpadak bana",
     "ऑपरेशन फ़्लड से ये मॉडल पूरे देश में फैला, और आगे चलकर भारत दुनिया का सबसे बड़ा दूध उत्पादक बना।",
     "Operation Flood se ye model poore desh mein phaila, aur aage chalkar Bharat duniya ka sabse bada doodh utpaadak bana."),
  S(["wiki:Amul girl", "commons:Amul hoarding"], "1966", "Amul girl ka janm", "Har khabar par ek mazedaar ad",
     "उन्नीस सौ छियासठ में आई अमूल गर्ल। हर बड़ी ख़बर पर एक मज़ेदार ऐड, और ब्रांड हर दिल में।",
     "1966 mein aayi Amul girl. Har badi khabar par ek mazedaar ad, aur brand har dil mein."),
  P(["wiki:Amul", "commons:Indian dairy farmer"], "Sabak", [["Ekta", "Chhote milkar bade"], ["Malik", "Kisan khud"], ["Brand", "Bharosa + mazaa"]],
     "सबक़: छोटे लोग मिल जाएँ, तो बड़ा बदलाव ला सकते हैं। और ब्रांड सिर्फ़ प्रोडक्ट नहीं, भरोसा होता है।",
     "Sabak: chhote log mil jaayen, toh bada badlaav la sakte hain. Aur brand sirf product nahi, bharosa hota hai."),
  CTA(["commons:Amul butter"], "अमूल का कौन सा प्रोडक्ट आपका फ़ेवरेट है? कमेंट करो, और फ़ॉलो करो।",
      "Amul ka kaun sa product aapka favourite hai? Comment karo, aur follow karo."),
 ]),
 C(18, "kodak", "Kodak: Apni Hi Khoj se Haara", [
  CT(["wiki:Kodak", "commons:Kodak film"], 18, "Digital camera banaya...", "PHIR USI SE HAARA!", "Kodak ki kahani",
     "जिस कंपनी ने डिजिटल कैमरा बनाया, वही डिजिटल दौर में डूब गई। ये है कोडक की कहानी।",
     "Jis company ne digital camera banaya, wahi digital daur mein doob gayi. Ye hai Kodak ki kahani."),
  S(["commons:Kodak film roll", "commons:Film camera"], "FILM KA RAJA", "Har tasveer = Kodak ki kamai", "Film roll se bada munaafa",
     "दशकों तक कोडक फ़ोटो फ़िल्म का राजा था। हर फ़िल्म रोल और हर प्रिंट से कमाई होती थी।",
     "Dashkon tak Kodak photo film ka raja tha. Har film roll aur har print se kamaai hoti thi."),
  S(["wiki:Steven Sasson", "commons:Digital camera"], "1975", "Kodak engineer ne digital camera banaya", "Steven Sasson",
     "उन्नीस सौ पचहत्तर में, कोडक के ही इंजीनियर स्टीवन सैसन ने पहला डिजिटल कैमरा बनाया।",
     "1975 mein, Kodak ke hi engineer Steven Sasson ne pehla digital camera banaya."),
  S(["commons:Kodak building", "commons:Old film camera"], "DAR", "Film ka business bachane ki fikr", "Naye idea ko aage nahi badhaya",
     "पर डर था, कि डिजिटल आया तो फ़िल्म की कमाई ख़त्म हो जाएगी। इसलिए कोडक ने अपनी ही खोज को पूरी ताक़त नहीं दी।",
     "Par darr tha, ki digital aaya toh film ki kamaai khatam ho jaayegi. Isliye Kodak ne apni hi khoj ko poori taaqat nahi di."),
  S(["commons:Smartphone camera", "commons:Digital photography"], "2012", "Kodak ne bankruptcy file ki", "Duniya digital ho chuki thi",
     "दुनिया डिजिटल हो गई, और दो हज़ार बारह में कोडक ने बैंकरप्सी फ़ाइल की।",
     "Duniya digital ho gayi, aur 2012 mein Kodak ne bankruptcy file ki."),
  P(["wiki:Kodak", "commons:Camera lens"], "Sabak", [["Khud ko", "Khud disrupt karo"], ["Purani kamai", "Hamesha nahi chalti"], ["Future", "Darr se nahi rukta"]],
     "सबक़: अगर आप ख़ुद को नहीं बदलोगे, तो कोई और आपको बदल देगा।",
     "Sabak: agar aap khud ko nahi badloge, toh koi aur aapko badal dega."),
  CTA(["commons:Kodak film"], "आपके घर में पुरानी फ़िल्म वाली फ़ोटो हैं? कमेंट करो, और फ़ॉलो करो।",
      "Aapke ghar mein purani film waali photo hain? Comment karo, aur follow karo."),
 ]),
 C(19, "blockbuster-netflix", "Blockbuster ne Netflix ko Na kaha", [
  CT(["wiki:Blockbuster LLC", "wiki:Netflix"], 19, "50 million ka offer", "NA KAHA!", "Blockbuster vs Netflix",
     "एक कंपनी को नेटफ़्लिक्स सिर्फ़ पचास मिलियन डॉलर में मिल रहा था। उसने मना कर दिया।",
     "Ek company ko Netflix sirf 50 million dollar mein mil raha tha. Usne mana kar diya."),
  S(["commons:Blockbuster store", "commons:VHS tapes"], "2000", "Blockbuster: movie rental ka raja", "Hazaron dukaanein",
     "दो हज़ार में ब्लॉकबस्टर मूवी किराये का राजा था, हज़ारों दुकानों के साथ।",
     "2000 mein Blockbuster movie kiraaye ka raja tha, hazaaron dukaanon ke saath."),
  S(["commons:DVD mail envelope", "wiki:Reed Hastings"], "OFFER", "Netflix: $50 million mein bikne ko taiyaar", "Blockbuster ne mazaak samjha",
     "नेटफ़्लिक्स तब डाक से डीवीडी भेजता था। उसके फ़ाउंडर्स ने कंपनी पचास मिलियन डॉलर में बेचने का ऑफ़र दिया, पर ब्लॉकबस्टर ने मना कर दिया।",
     "Netflix tab daak se DVD bhejta tha. Uske founders ne company 50 million dollar mein bechne ka offer diya, par Blockbuster ne mana kar diya."),
  S(["commons:Streaming TV", "wiki:Netflix"], "STREAMING", "Netflix online ho gaya", "Ghar baithe movie",
     "फिर नेटफ़्लिक्स ऑनलाइन स्ट्रीमिंग पर आ गया। लोग दुकान जाने के बजाय घर बैठे फ़िल्में देखने लगे।",
     "Phir Netflix online streaming par aa gaya. Log dukaan jaane ke bajaay ghar baithe filmein dekhne lage."),
  S(["commons:Closed store", "commons:Last Blockbuster store"], "2010", "Blockbuster bankrupt", "Netflix duniya bhar mein",
     "दो हज़ार दस में ब्लॉकबस्टर दिवालिया हो गया, और नेटफ़्लिक्स दुनिया भर में छा गया।",
     "2010 mein Blockbuster diwaaliya ho gaya, aur Netflix duniya bhar mein chha gaya."),
  P(["wiki:Netflix", "commons:Movie theater"], "Sabak", [["Chhota", "Kabhi kam mat aanko"], ["Customer", "Aaram chahta hai"], ["Badlaav", "Pehle pakdo"]],
     "सबक़: छोटे खिलाड़ी को कभी कम मत आँको। ग्राहक जहाँ आराम पाएगा, वहीं जाएगा।",
     "Sabak: chhote khiladi ko kabhi kam mat aanko. Graahak jahan aaram paayega, wahin jaayega."),
  CTA(["wiki:Netflix"], "आपकी फ़ेवरेट वेब सीरीज़ कौन सी है? कमेंट करो, और फ़ॉलो करो।",
      "Aapki favourite web series kaun si hai? Comment karo, aur follow karo."),
 ]),
 C(20, "maggi-2015", "Maggi: Ban se Wapsi", [
  CT(["wiki:Maggi", "commons:Maggi noodles"], 20, "Do minute ka nashta", "BAN HO GAYA!", "Maggi 2015",
     "दो हज़ार पंद्रह में, भारत की सबसे पसंदीदा मैगी पर बैन लग गया। फिर ये वापस कैसे आई?",
     "2015 mein, Bharat ki sabse pasandeeda Maggi par ban lag gaya. Phir ye wapas kaise aayi?"),
  S(["commons:Maggi noodles bowl", "commons:Instant noodles"], "2015", "Test mein sawaal uthe", "Lead aur MSG par vivaad",
     "कुछ सरकारी टेस्ट में मैगी में लेड और एमएसजी को लेकर सवाल उठे।",
     "Kuch sarkari test mein Maggi mein lead aur MSG ko lekar sawaal uthe."),
  S(["wiki:Food Safety and Standards Authority of India", "commons:Supermarket shelves India"], "JUNE 2015", "FSSAI ne rok lagayi", "Dukaanon se Maggi hatayi gayi",
     "जून दो हज़ार पंद्रह में फ़ूड रेगुलेटर ने रोक लगाई, और दुकानों से मैगी हटा दी गई। हज़ारों टन मैगी नष्ट की गई।",
     "June 2015 mein food regulator ne rok lagaayi, aur dukaanon se Maggi hata di gayi. Hazaaron ton Maggi nasht ki gayi."),
  S(["commons:Court India", "commons:Laboratory testing"], "WAPSI", "Court aur naye tests", "Nov 2015: Maggi wapas",
     "कंपनी कोर्ट गई, नए टेस्ट हुए, और नवंबर दो हज़ार पंद्रह में मैगी फिर से बाज़ार में लौट आई।",
     "Company court gayi, naye test hue, aur November 2015 mein Maggi phir se bazaar mein laut aayi."),
  S(["commons:Maggi noodles", "commons:Kitchen India"], "BHAROSA", "Brand ki asli taqat", "Log wapas laut aaye",
     "सबसे बड़ी बात: लोगों का पुराना लगाव। धीरे-धीरे मैगी ने फिर से अपनी जगह बना ली।",
     "Sabse badi baat: logon ka purana lagaav. Dheere-dheere Maggi ne phir se apni jagah bana li."),
  P(["wiki:Maggi", "commons:Noodles"], "Sabak", [["Crisis", "Kabhi bhi aa sakta hai"], ["Jawab", "Saaf aur tez"], ["Bharosa", "Asli poonji"]],
     "सबक़: संकट किसी भी ब्रांड पर आ सकता है। साफ़ जवाब और लोगों का भरोसा ही वापसी करवाता है।",
     "Sabak: sankat kisi bhi brand par aa sakta hai. Saaf jawaab aur logon ka bharosa hi wapsi karvaata hai."),
  CTA(["commons:Maggi noodles bowl"], "मैगी में आप क्या डालते हो? कमेंट करो, और फ़ॉलो करो।",
      "Maggi mein aap kya daalte ho? Comment karo, aur follow karo."),
 ]),
 C(21, "tata-nano", "Tata Nano: Lakhtakia ka Sapna", [
  CT(["wiki:Tata Nano", "commons:Tata Nano"], 21, "1 lakh ki car", "SAPNA YA SABAK?", "Tata Nano ki kahani",
     "एक लाख रुपये की कार, जो हर परिवार का सपना पूरा करने आई थी। फिर क्या हुआ?",
     "Ek lakh rupaye ki car, jo har parivaar ka sapna poora karne aayi thi. Phir kya hua?"),
  S(["wiki:Ratan Tata", "commons:Family on scooter India"], "SOCH", "Scooter par poora parivaar", "Ratan Tata ka sapna",
     "रतन टाटा ने बारिश में स्कूटर पर पूरे परिवार को भीगते देखा। सोचा, इनके लिए एक सस्ती, सुरक्षित कार हो।",
     "Ratan Tata ne baarish mein scooter par poore parivaar ko bheegte dekha. Socha, inke liye ek sasti, surakshit car ho."),
  S(["wiki:Singur", "wiki:Sanand"], "2008", "Singur vivaad", "Plant Gujarat ke Sanand gaya",
     "बंगाल के सिंगूर में ज़मीन पर विरोध हुआ। फ़ैक्ट्री गुजरात के साणंद ले जानी पड़ी, और देरी हुई।",
     "Bengal ke Singur mein zameen par virodh hua. Factory Gujarat ke Sanand le jaani padi, aur deri hui."),
  S(["commons:Tata Nano", "commons:Car showroom India"], "IMAGE", "'Sabse sasti car' ka tag", "Log status ke liye car lete hain",
     "सबसे बड़ी दिक़्क़त: सबसे सस्ती कार का टैग। लोग कार सिर्फ़ ज़रूरत नहीं, इज़्ज़त के लिए भी ख़रीदते हैं।",
     "Sabse badi dikkat: sabse sasti car ka tag. Log car sirf zaroorat nahi, izzat ke liye bhi khareedte hain."),
  S(["commons:Tata Nano road", "wiki:Tata Motors"], "2018", "Production lagbhag band", "Sapna adhoora reh gaya",
     "बिक्री कम होती गई, और कुछ सालों बाद नैनो का प्रोडक्शन लगभग बंद हो गया।",
     "Bikri kam hoti gayi, aur kuch saalon baad Nano ka production lagbhag band ho gaya."),
  P(["wiki:Tata Nano", "commons:Indian road traffic"], "Sabak", [["Sasta", "Har baar nahi bikta"], ["Emotion", "Customer ka gaurav"], ["Positioning", "Naam hi brand hai"]],
     "सबक़: सिर्फ़ सस्ता होना काफ़ी नहीं। ग्राहक की भावना और इज़्ज़त को समझना ज़रूरी है।",
     "Sabak: sirf sasta hona kaafi nahi. Graahak ki bhaavna aur izzat ko samajhna zaroori hai."),
  CTA(["commons:Tata Nano"], "आपकी पहली कार कौन सी थी, या होगी? कमेंट करो, और फ़ॉलो करो।",
      "Aapki pehli car kaun si thi, ya hogi? Comment karo, aur follow karo."),
 ]),
]
for v in CS:
    n = int(v["title"].split()[2].strip(":")); f = f"cs{n:02d}.json"
    json.dump(v, open(os.path.join(OUT, f), "w"), ensure_ascii=False, indent=1)
    index.append({"file": f, "type": "other", "title": v["title"]})

json.dump(index, open(os.path.join(OUT, "index.json"), "w"), ensure_ascii=False, indent=1)
print(len(index), "items")
