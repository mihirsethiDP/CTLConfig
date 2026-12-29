/* v8 · msg8.js: every message CloseTheLoop sends, in one place.
   The screens show these words (the User Center, a plant's Messages page, an issue), and the hand-off to the developers is written
   from this same list, so what is approved with WhatsApp is what a person saw here.
     · WhatsApp templates are all UTILITY: each is about the recipient's own plant, says what happened and what to do, and carries
       nothing promotional, no greeting and no survey.
     · A message about an issue can be answered from the message: "I am on it" starts the issue in that person's name, "I need help"
       tells the level above at once (an Operator's call reaches the Leads, a Lead's call the Senior Lead).
     · Words in braces are filled in when it is sent. A template is numbered in the order its own text uses its values, so the
       numbers of one message can differ by language. A value never starts or ends a message, and two values always have fixed
       words between them.
     · Four languages: English, Hindi, Marathi, Tamil. In the three translations every value stands alone after a label ("இடம்: {place}"),
       so no case ending has to be joined to a name or a number. They are first drafts and need a native reader before they are submitted.
     · A value is sent in the reader's language too: SAY holds the small sentences that are values (where an issue stands, how it
       closed, what was read). Names from the plant's set-up go as the plant has them.
   window.V8MSG = { LANGS, LIST, VOICE, EMAIL, get(id), render(id, vars, lang, way) → { body, buttons }, sample(id, lang, way),
                    numbered(id, lang, way) → body with {{n}} in the order of that text, order(m, lang, way) → its values in that order, names(m, way), sampleVars(m, lang), forIssue(step, cls, how, rid) → id,
                    forDay(slot, role) → id, dur(hours, lang), sev(cls, lang), say(key, lang, vars), bubble(id, vars, lang, opts) } */
(function (root) {
  'use strict';
  const LANGS = [['en', 'English'], ['hi', 'हिन्दी'], ['mr', 'मराठी'], ['ta', 'தமிழ்']];
  /* the severity words are the ones the phone screens use (assets/lang77.js) */
  const SEV = { emergency: { en: 'Emergency', hi: 'आपातकाल', mr: 'आणीबाणी', ta: 'அவசரநிலை' }, major: { en: 'Major', hi: 'गंभीर', mr: 'गंभीर', ta: 'பெரியது' }, minor: { en: 'Minor', hi: 'मामूली', mr: 'किरकोळ', ta: 'சிறியது' }, caution: { en: 'Caution', hi: 'सावधानी', mr: 'सावधान', ta: 'எச்சரிக்கை' } };
  const sev = (cls, lang) => (SEV[cls] && (SEV[cls][lang] || SEV[cls].en)) || cls;
  /* a length of time in the reader's language: 30 min, 8 hours, 1 day, 3 days */
  const DUR = { en: { min: (n) => `${n} min`, hour: (n) => `${n} ${n === 1 ? 'hour' : 'hours'}`, day: (n) => `${n} ${n === 1 ? 'day' : 'days'}` }, hi: { min: (n) => `${n} मिनट`, hour: (n) => `${n} ${n === 1 ? 'घंटा' : 'घंटे'}`, day: (n) => `${n} दिन` }, mr: { min: (n) => `${n} मिनिटे`, hour: (n) => `${n} तास`, day: (n) => `${n} दिवस` }, ta: { min: (n) => `${n} நிமிடம்`, hour: (n) => `${n} மணி நேரம்`, day: (n) => `${n} ${n === 1 ? 'நாள்' : 'நாட்கள்'}` } };
  function dur(h, lang) { const d = DUR[lang] || DUR.en; h = +h; if (h >= 24 && h % 24 === 0) return d.day(h / 24); if (h < 1) return d.min(Math.round(h * 60)); return d.hour(Math.round(h * 100) / 100); }
  const BTN = { ack: { en: 'I am on it', hi: 'काम शुरू किया', mr: 'काम सुरू केले', ta: 'பணி தொடங்கினேன்' }, help: { en: 'I need help', hi: 'मदद चाहिए', mr: 'मदत हवी', ta: 'உதவி தேவை' }, open: { en: 'Open the list', hi: 'सूची खोलें', mr: 'यादी उघडा', ta: 'பட்டியலைத் திற' }, issue: { en: 'Open the issue', hi: 'समस्या खोलें', mr: 'समस्या उघडा', ta: 'சிக்கலைத் திற' } };
  /* small sentences that are sent as a value */
  const SAY = {
    not_started: { en: 'Nobody has started it', hi: 'किसी ने काम शुरू नहीं किया है', mr: 'कोणीही काम सुरू केलेले नाही', ta: 'யாரும் பணியைத் தொடங்கவில்லை' },
    started: { en: '{who} started it on {time}', hi: '{who} ने काम शुरू किया, समय: {time}', mr: '{who} यांनी काम सुरू केले, वेळ: {time}', ta: 'பணியைத் தொடங்கியவர்: {who}, நேரம்: {time}' },
    started_anon: { en: 'Someone started it on {time}', hi: 'काम शुरू हुआ, समय: {time}', mr: 'काम सुरू झाले, वेळ: {time}', ta: 'பணி தொடங்கிய நேரம்: {time}' },
    closed_reading: { en: 'The reading came back by itself on {time}', hi: 'रीडिंग अपने आप ठीक हो गई, समय: {time}', mr: 'रीडिंग आपोआप ठीक झाली, वेळ: {time}', ta: 'அளவீடு தானாகவே சரியானது, நேரம்: {time}' },
    closed_false: { en: 'Closed as not a real problem by {who} on {time}', hi: 'असली समस्या नहीं थी, इसलिए बंद की गई। बंद करने वाले: {who}, समय: {time}', mr: 'खरी समस्या नव्हती, म्हणून बंद केली. बंद करणारे: {who}, वेळ: {time}', ta: 'உண்மையான சிக்கல் அல்ல என்று மூடப்பட்டது. மூடியவர்: {who}, நேரம்: {time}' },
    closed_fixed: { en: 'Fixed and closed by {who} on {time}', hi: 'ठीक करके बंद की गई। बंद करने वाले: {who}, समय: {time}', mr: 'दुरुस्त करून बंद केली. बंद करणारे: {who}, वेळ: {time}', ta: 'சரிசெய்து மூடப்பட்டது. மூடியவர்: {who}, நேரம்: {time}' },
    closed_cause: { en: 'Fixed and closed by {who} on {time}. Cause: {cause}', hi: 'ठीक करके बंद की गई। बंद करने वाले: {who}, समय: {time}। कारण: {cause}', mr: 'दुरुस्त करून बंद केली. बंद करणारे: {who}, वेळ: {time}. कारण: {cause}', ta: 'சரிசெய்து மூடப்பட்டது. மூடியவர்: {who}, நேரம்: {time}. காரணம்: {cause}' },
    reading: { en: '{name} {value}, limit {limit}', hi: '{name} {value}, सीमा {limit}', mr: '{name} {value}, मर्यादा {limit}', ta: '{name} {value}, வரம்பு {limit}' },
    reading_state: { en: '{name} reads {value}', hi: '{name} की रीडिंग: {value}', mr: '{name} ची रीडिंग: {value}', ta: '{name} அளவீடு: {value}' },
    reported_by: { en: 'Reported by {who}', hi: 'बताने वाले: {who}', mr: 'कळवणारे: {who}', ta: 'தெரிவித்தவர்: {who}' },
    reported: { en: 'Reported at the plant', hi: 'प्लांट पर बताई गई', mr: 'प्लांटवर कळवली गेली', ta: 'ஆலையில் தெரிவிக்கப்பட்டது' },
    several: { en: 'Several readings together', hi: 'कई रीडिंग एक साथ', mr: 'अनेक रीडिंग एकत्र', ta: 'பல அளவீடுகள் சேர்ந்து' },
    /* an alert that reads several readings of one kind: what they all read */
    all_read: { en: 'Every {what} reads {value}', hi: 'हर {what} की रीडिंग: {value}', mr: 'प्रत्येक {what} ची रीडिंग: {value}', ta: 'ஒவ்வொரு {what} அளவீடு: {value}' },
    /* a started issue that closed by itself: its reading came back and stayed back for a day */
    closed_stayed: { en: 'The reading came back on {time} and has stayed back for a day', hi: 'रीडिंग ठीक हो गई और एक दिन से ठीक है। ठीक होने का समय: {time}', mr: 'रीडिंग ठीक झाली आणि एक दिवसापासून ठीक आहे. ठीक झाल्याची वेळ: {time}', ta: 'அளவீடு சரியாகி ஒரு நாளாகச் சரியாகவே உள்ளது. சரியான நேரம்: {time}' },
    past_line: { en: '{name} {value}, past its {band} line', hi: '{name} {value}, {band} सीमा के पार', mr: '{name} {value}, {band} मर्यादेपलीकडे', ta: '{name} {value}, {band} வரம்பைத் தாண்டியது' },
    the_plant: { en: 'the whole plant', hi: 'पूरा प्लांट', mr: 'संपूर्ण प्लांट', ta: 'முழு ஆலை' },
    open_issues: { en: 'the open issues', hi: 'खुली समस्याएँ', mr: 'उघड्या समस्या', ta: 'திறந்த சிக்கல்கள்' },
    clock: { en: 'Start within {start}, fix within {fix}.' },
    no_clock: { en: 'A Caution has no clock, and nobody is chased.' },
    times: { en: '{title} ({n} times)', hi: '{title} ({n} बार)', mr: '{title} ({n} वेळा)', ta: '{title} ({n} முறை)' },
    /* the places a Lead is told about in one message: two by name, the rest as a count */
    and_more: { en: '{list} and {n} more', hi: '{list} और {n} अन्य', mr: '{list} आणि आणखी {n}', ta: '{list} மற்றும் மேலும் {n}' },
  };
  const fill = (text, vars, miss) => String(text || '').replace(/\{([a-z_]+)\}/g, (m, k) => (vars && vars[k] != null && vars[k] !== '' ? String(vars[k]) : miss == null ? m : miss));
  /* a value that already carries its reading's name ("pH 3.7") is not given the name again */
  const say = (key, lang, vars) => { const x = SAY[key]; if (!x) return ''; let v = vars; if (v && v.name != null && v.value != null && String(v.name) !== '' && String(v.value).toLowerCase().indexOf(String(v.name).toLowerCase() + ' ') === 0) v = Object.assign({}, v, { name: '' }); return fill(x[lang] || x.en, v, '').replace(/^\s+/, '').replace(/\s{2,}/g, ' '); };

  /* vars: [name, what it is, sample]. The numbers {{1}}, {{2}}, … follow the order each text uses them (order()).   buttons: quick replies (ack, help) or one link (open, issue)
     A sample that starts with "@" is a sentence from SAY, drawn in the reader's language: "@key|name=value|…" */
  const LIST = [
    { id: 'ctl_emergency_opened', group: 'Issue', when: 'An Emergency opens', to: 'Operator, Lead, Senior Lead', ways: ['whatsapp', 'sms'], buttons: ['ack', 'help'],
      vars: [['plant', 'The plant', 'DigitalPaani'], ['title', 'The issue', 'No blower running'], ['place', 'Where: the tag and the plant\'s own name', 'MBBR-1 (Bioreactor 1)'], ['reading', 'What was read, or who reported it', '@all_read|what=blower|value=OFF'], ['start', 'Time to start', '1 hour']],
      body: { en: 'Emergency at {plant}, at {place}. The issue: {title}. Details: {reading}. Start within {start}: go there now and make the place safe.',
        hi: 'प्लांट {plant} में आपातकाल: {place} पर {title}। विवरण: {reading}। शुरू करने की समय-सीमा {start} है: अभी वहाँ जाएँ और जगह सुरक्षित करें।',
        mr: 'प्लांट {plant} मध्ये आणीबाणी: {place} येथे {title}. तपशील: {reading}. काम सुरू करण्याची मुदत {start} आहे: आत्ताच तिथे जा आणि जागा सुरक्षित करा.',
        ta: 'ஆலை {plant}: அவசரநிலை. இடம்: {place}. சிக்கல்: {title}. விவரம்: {reading}. பணி தொடங்க வேண்டிய கால அளவு {start}: இப்போதே அங்கு சென்று இடத்தைப் பாதுகாப்பாக்குங்கள்.' },
      sms: { en: 'CloseTheLoop: EMERGENCY at {plant}, at {place}. Issue: {title}. Go there now. Start within {start}, from now.', hi: 'CloseTheLoop: {plant} में आपातकाल: {place} पर {title}। अभी वहाँ जाएँ। शुरू करने की समय-सीमा {start} है, अभी से गिनकर।', mr: 'CloseTheLoop: {plant} मध्ये आणीबाणी: {place} येथे {title}. आत्ताच तिथे जा. सुरू करण्याची मुदत {start} आहे, आतापासून मोजून.', ta: 'CloseTheLoop: ஆலை {plant}: அவசரநிலை. இடம்: {place}. சிக்கல்: {title}. இப்போதே செல்லுங்கள். தொடங்க வேண்டிய கால அளவு {start}; இப்போதிலிருந்து கணக்கிடப்படும்.' } },
    { id: 'ctl_issue_opened_major', group: 'Issue', when: 'A Major issue opens', to: 'Operator, Lead, Senior Lead', ways: ['whatsapp', 'sms'], buttons: ['ack', 'help'],
      vars: [['plant', 'The plant', 'DigitalPaani'], ['title', 'The issue', 'DO low'], ['place', 'Where', 'AT-2 (Aeration Tank 2)'], ['reading', 'What was read, or who reported it', '@reading|name=Dissolved oxygen|value=0.9 mg/L|limit=1.0 mg/L'], ['start', 'Time to start', '8 hours'], ['fix', 'Time to fix', '1 day']],
      body: { en: 'Major issue at {plant}, at {place}. The issue: {title}. Details: {reading}. Start work within {start} and fix it within {fix}, counted from now.',
        hi: 'प्लांट {plant} में गंभीर समस्या: {place} पर {title}। विवरण: {reading}। काम शुरू करने की समय-सीमा {start} और ठीक करने की समय-सीमा {fix} है, अभी से गिनकर।',
        mr: 'प्लांट {plant} मध्ये गंभीर समस्या: {place} येथे {title}. तपशील: {reading}. काम सुरू करण्याची मुदत {start} आणि दुरुस्तीची मुदत {fix} आहे, आतापासून मोजून.',
        ta: 'ஆலை {plant}: பெரிய சிக்கல். இடம்: {place}. சிக்கல்: {title}. விவரம்: {reading}. பணி தொடங்க வேண்டிய கால அளவு {start}; சரிசெய்ய வேண்டிய கால அளவு {fix}; இப்போதிலிருந்து கணக்கிடப்படும்.' },
      sms: { en: 'CloseTheLoop: Major issue at {plant}, at {place}. Issue: {title}. Start within {start}, fix within {fix}, from now.', hi: 'CloseTheLoop: {plant} में गंभीर समस्या: {place} पर {title}। शुरू करने की समय-सीमा {start}, ठीक करने की समय-सीमा {fix} है, अभी से गिनकर।', mr: 'CloseTheLoop: {plant} मध्ये गंभीर समस्या: {place} येथे {title}. सुरू करण्याची मुदत {start}, दुरुस्तीची मुदत {fix} आहे, आतापासून मोजून.', ta: 'CloseTheLoop: ஆலை {plant}: பெரிய சிக்கல். இடம்: {place}. சிக்கல்: {title}. தொடங்க வேண்டிய கால அளவு {start}; சரிசெய்ய வேண்டிய கால அளவு {fix}; இப்போதிலிருந்து கணக்கிடப்படும்.' } },
    { id: 'ctl_issue_opened_minor', group: 'Issue', when: 'A Minor issue opens', to: 'Operator', ways: ['whatsapp', 'sms'], buttons: ['ack', 'help'],
      vars: [['plant', 'The plant', 'DigitalPaani'], ['title', 'The issue', 'Sludge blanket high'], ['place', 'Where', 'SC-1 (Secondary clarifier)'], ['reading', 'What was read, or who reported it', '@reading|name=Sludge blanket|value=1.6 m|limit=1.5 m'], ['start', 'Time to start', '1 day'], ['fix', 'Time to fix', '3 days']],
      body: { en: 'Minor issue at {plant}, at {place}. The issue: {title}. Details: {reading}. Start work within {start} and fix it within {fix}, counted from now.',
        hi: 'प्लांट {plant} में मामूली समस्या: {place} पर {title}। विवरण: {reading}। काम शुरू करने की समय-सीमा {start} और ठीक करने की समय-सीमा {fix} है, अभी से गिनकर।',
        mr: 'प्लांट {plant} मध्ये किरकोळ समस्या: {place} येथे {title}. तपशील: {reading}. काम सुरू करण्याची मुदत {start} आणि दुरुस्तीची मुदत {fix} आहे, आतापासून मोजून.',
        ta: 'ஆலை {plant}: சிறிய சிக்கல். இடம்: {place}. சிக்கல்: {title}. விவரம்: {reading}. பணி தொடங்க வேண்டிய கால அளவு {start}; சரிசெய்ய வேண்டிய கால அளவு {fix}; இப்போதிலிருந்து கணக்கிடப்படும்.' },
      sms: { en: 'CloseTheLoop: Minor issue at {plant}, at {place}. Issue: {title}. Start within {start}, fix within {fix}, from now.', hi: 'CloseTheLoop: {plant} में मामूली समस्या: {place} पर {title}। शुरू करने की समय-सीमा {start}, ठीक करने की समय-सीमा {fix} है, अभी से गिनकर।', mr: 'CloseTheLoop: {plant} मध्ये किरकोळ समस्या: {place} येथे {title}. सुरू करण्याची मुदत {start}, दुरुस्तीची मुदत {fix} आहे, आतापासून मोजून.', ta: 'CloseTheLoop: ஆலை {plant}: சிறிய சிக்கல். இடம்: {place}. சிக்கல்: {title}. தொடங்க வேண்டிய கால அளவு {start}; சரிசெய்ய வேண்டிய கால அளவு {fix}; இப்போதிலிருந்து கணக்கிடப்படும்.' } },
    { id: 'ctl_emergency_client', group: 'Issue', when: 'An Emergency opens, or an issue becomes one', to: 'Client viewer', ways: ['whatsapp', 'sms'], buttons: [],
      vars: [['plant', 'The plant', 'DigitalPaani'], ['title', 'The issue', 'No blower running'], ['place', 'Where', 'MBBR-1 (Bioreactor 1)'], ['time', 'When it was raised', 'Thu 29 Oct, 10:10']],
      body: { en: 'Emergency at {plant}, at {place}. The issue: {title}, raised on {time}. The plant team has been told.',
        hi: 'प्लांट {plant} में आपातकाल: {place} पर {title}, दर्ज होने का समय {time} है। प्लांट की टीम को बता दिया गया है।',
        mr: 'प्लांट {plant} मध्ये आणीबाणी: {place} येथे {title}, नोंद झाल्याची वेळ {time} आहे. प्लांटच्या टीमला कळवले आहे.',
        ta: 'ஆலை {plant}: அவசரநிலை. இடம்: {place}. சிக்கல்: {title}. பதிவான நேரம்: {time}. ஆலைக் குழுவுக்குத் தெரிவிக்கப்பட்டது.' },
      sms: { en: 'CloseTheLoop: Emergency at {plant}, at {place}. Issue: {title}, raised on {time}. The plant team has been told.', hi: 'CloseTheLoop: {plant} में आपातकाल: {place} पर {title}, समय {time} है। प्लांट की टीम को बता दिया गया है।', mr: 'CloseTheLoop: {plant} मध्ये आणीबाणी: {place} येथे {title}, वेळ {time} आहे. प्लांटच्या टीमला कळवले आहे.', ta: 'CloseTheLoop: ஆலை {plant}: அவசரநிலை. இடம்: {place}. சிக்கல்: {title}. நேரம்: {time}. ஆலைக் குழுவுக்குத் தெரிவிக்கப்பட்டது.' } },
    { id: 'ctl_issue_stepped_up', group: 'Issue', when: 'An open issue becomes more severe', to: 'Whoever is told when that severity opens', ways: ['whatsapp', 'sms'], buttons: ['ack', 'help'],
      vars: [['plant', 'The plant', 'DigitalPaani'], ['title', 'The issue', 'DO low'], ['place', 'Where', 'AT-2 (Aeration Tank 2)'], ['severity', 'The severity now, in the reader\'s language', 'Major'], ['reading', 'What was read', '@reading|name=Dissolved oxygen|value=0.6 mg/L|limit=1.0 mg/L'], ['start', 'Time to start, counted from now', '8 hours'], ['fix', 'Time to fix, counted from now', '1 day']],
      body: { en: 'Update for {plant}: the issue {title} at {place} has become worse. Severity now: {severity}. Details: {reading}. Start work within {start} and fix it within {fix}, counted from now.',
        hi: 'प्लांट {plant} से अपडेट: {place} पर समस्या {title} और बिगड़ गई है। अब गंभीरता: {severity}। विवरण: {reading}। काम शुरू करने की समय-सीमा {start} और ठीक करने की समय-सीमा {fix} है, अभी से गिनकर।',
        mr: 'प्लांट {plant} कडून अपडेट: {place} येथील समस्या {title} आणखी बिघडली आहे. आताची तीव्रता: {severity}. तपशील: {reading}. काम सुरू करण्याची मुदत {start} आणि दुरुस्तीची मुदत {fix} आहे, आतापासून मोजून.',
        ta: 'ஆலை {plant}: புதுப்பிப்பு. இடம்: {place}. சிக்கல்: {title}. இது மேலும் மோசமாகியுள்ளது. இப்போதைய தீவிரம்: {severity}. விவரம்: {reading}. பணி தொடங்க வேண்டிய கால அளவு {start}; சரிசெய்ய வேண்டிய கால அளவு {fix}; இப்போதிலிருந்து கணக்கிடப்படும்.' },
      sms: { en: 'CloseTheLoop: at {plant} the issue {title} at {place} is worse. Severity now: {severity}. Start within {start}, fix within {fix}, from now.', hi: 'CloseTheLoop: {plant} में {place} पर {title} और बिगड़ी। अब गंभीरता: {severity}। शुरू करने की समय-सीमा {start}, ठीक करने की समय-सीमा {fix} है, अभी से गिनकर।', mr: 'CloseTheLoop: {plant} मध्ये {place} येथील {title} आणखी बिघडली. आताची तीव्रता: {severity}. काम सुरू करण्याची मुदत {start}, दुरुस्तीची मुदत {fix} आहे, आतापासून मोजून.', ta: 'CloseTheLoop: ஆலை {plant}: சிக்கல் மோசமாகியுள்ளது. இடம்: {place}. சிக்கல்: {title}. இப்போதைய தீவிரம்: {severity}. தொடங்க வேண்டிய கால அளவு {start}; சரிசெய்ய வேண்டிய கால அளவு {fix}; இப்போதிலிருந்து கணக்கிடப்படும்.' } },
    { id: 'ctl_issue_not_started', group: 'Issue', when: 'Nobody has started an issue in time', to: 'Lead (and whoever the table names)', ways: ['whatsapp', 'sms'], buttons: ['ack'],
      vars: [['plant', 'The plant', 'DigitalPaani'], ['title', 'The issue', 'DO low'], ['place', 'Where', 'AT-2 (Aeration Tank 2)'], ['severity', 'Its severity', 'Major'], ['since', 'Since when it has had that severity', 'Thu 29 Oct, 07:40'], ['fix_by', 'When it must be fixed by', 'Fri 30 Oct, 07:40']],
      body: { en: 'At {plant} nobody has started {title} at {place}. It has been {severity} since {since}. It must be fixed by {fix_by}, so send someone now.',
        hi: 'प्लांट {plant} में {place} पर {title} पर किसी ने काम शुरू नहीं किया है। गंभीरता: {severity}, कब से: {since}। ठीक करने की आख़िरी समय-सीमा {fix_by} है, इसलिए अभी किसी को भेजें।',
        mr: 'प्लांट {plant} मध्ये {place} येथील {title} वर कोणीही काम सुरू केलेले नाही. तीव्रता: {severity}, केव्हापासून: {since}. दुरुस्तीची अंतिम मुदत {fix_by} आहे, म्हणून आत्ताच कोणाला तरी पाठवा.',
        ta: 'ஆலை {plant}: யாரும் பணியைத் தொடங்கவில்லை. இடம்: {place}. சிக்கல்: {title}. தீவிரம்: {severity}. எப்போதிலிருந்து: {since}. சரிசெய்ய வேண்டிய கடைசி நேரம்: {fix_by}. இப்போதே ஒருவரை அனுப்புங்கள்.' },
      sms: { en: 'CloseTheLoop: at {plant} nobody has started {title} at {place}. Severity: {severity}. Fix by {fix_by}: send someone now.', hi: 'CloseTheLoop: {plant} में {place} पर {title} पर काम शुरू नहीं हुआ। गंभीरता: {severity}। ठीक करने की आख़िरी समय-सीमा {fix_by} है, अभी किसी को भेजें।', mr: 'CloseTheLoop: {plant} मध्ये {place} येथील {title} वर काम सुरू झाले नाही. तीव्रता: {severity}. दुरुस्तीची अंतिम मुदत {fix_by} आहे, आत्ताच कोणाला तरी पाठवा.', ta: 'CloseTheLoop: ஆலை {plant}: யாரும் பணியைத் தொடங்கவில்லை. இடம்: {place}. சிக்கல்: {title}. தீவிரம்: {severity}. சரிசெய்ய வேண்டிய கடைசி நேரம்: {fix_by}. இப்போதே ஒருவரை அனுப்புங்கள்.' } },
    { id: 'ctl_issue_overdue', group: 'Issue', when: 'An issue is overdue: not fixed in time', to: 'Whoever the table names (Senior Lead for Major and Minor)', ways: ['whatsapp', 'sms'], buttons: ['issue'],
      vars: [['plant', 'The plant', 'DigitalPaani'], ['title', 'The issue', 'DO low'], ['place', 'Where', 'AT-2 (Aeration Tank 2)'], ['severity', 'Its severity', 'Major'], ['since', 'Since when it has had that severity', 'Thu 29 Oct, 07:40'], ['state', 'Where it stands, as a sentence without its full stop', '@started|who=Dheeraj Kumar|time=Thu 29 Oct, 07:50']],
      body: { en: 'Overdue at {plant}, at {place}. The issue {title} is still not fixed. It has been {severity} since {since}. Where it stands: {state}. Open the app to see the record.',
        hi: 'प्लांट {plant} में समय निकल गया: {place} पर {title} अब तक ठीक नहीं हुई। गंभीरता: {severity}, कब से: {since}। अभी की स्थिति: {state}। पूरा रिकॉर्ड ऐप में देखें।',
        mr: 'प्लांट {plant} मध्ये मुदत संपली: {place} येथील {title} अजून दुरुस्त झालेली नाही. तीव्रता: {severity}, केव्हापासून: {since}. सध्याची स्थिती: {state}. पूर्ण नोंद ॲपमध्ये पहा.',
        ta: 'ஆலை {plant}: காலக்கெடு கடந்தது. இடம்: {place}. சிக்கல்: {title}. இது இன்னும் சரிசெய்யப்படவில்லை. தீவிரம்: {severity}. எப்போதிலிருந்து: {since}. தற்போதைய நிலை: {state}. முழுப் பதிவை ஆப்பில் பாருங்கள்.' },
      sms: { en: 'CloseTheLoop: overdue at {plant}, at {place}. The issue {title} is not fixed. Severity: {severity}. See the app.', hi: 'CloseTheLoop: {plant} में समय निकल गया: {place} पर {title} ठीक नहीं हुई। गंभीरता: {severity}। ऐप देखें।', mr: 'CloseTheLoop: {plant} मध्ये मुदत संपली: {place} येथील {title} दुरुस्त झाली नाही. तीव्रता: {severity}. ॲप पहा.', ta: 'CloseTheLoop: ஆலை {plant}: காலக்கெடு கடந்தது. இடம்: {place}. சிக்கல்: {title}. இது இன்னும் சரிசெய்யப்படவில்லை. தீவிரம்: {severity}. ஆப்பைப் பாருங்கள்.' } },
    { id: 'ctl_issue_twice_overdue', group: 'Issue', when: 'An issue is twice overdue', to: 'Lead, Senior Lead', ways: ['whatsapp', 'sms'], buttons: ['issue'],
      vars: [['plant', 'The plant', 'DigitalPaani'], ['title', 'The issue', 'DO low'], ['place', 'Where', 'AT-2 (Aeration Tank 2)'], ['severity', 'Its severity', 'Major'], ['since', 'Since when it has had that severity', 'Thu 29 Oct, 07:40'], ['state', 'Where it stands, as a sentence without its full stop', '@started|who=Dheeraj Kumar|time=Thu 29 Oct, 07:50']],
      body: { en: 'Twice overdue at {plant}, at {place}. The issue {title} is still open. It has been {severity} since {since}. Where it stands: {state}. Nobody is told again as time passes, so act on it now.',
        hi: 'प्लांट {plant} में दोगुना समय निकल गया: {place} पर {title} अब भी खुली है। गंभीरता: {severity}, कब से: {since}। अभी की स्थिति: {state}। आगे समय बीतने पर किसी को नहीं बताया जाएगा, इसलिए अभी कार्रवाई करें।',
        mr: 'प्लांट {plant} मध्ये दुप्पट मुदत संपली: {place} येथील {title} अजून उघडी आहे. तीव्रता: {severity}, केव्हापासून: {since}. सध्याची स्थिती: {state}. यापुढे वेळ गेल्यावर कोणालाही कळवले जाणार नाही, म्हणून आत्ताच कृती करा.',
        ta: 'ஆலை {plant}: காலக்கெடு இருமடங்கு கடந்தது. இடம்: {place}. சிக்கல்: {title}. இது இன்னும் திறந்தே உள்ளது. தீவிரம்: {severity}. எப்போதிலிருந்து: {since}. தற்போதைய நிலை: {state}. இனி நேரம் கடந்தாலும் யாருக்கும் தெரிவிக்கப்படாது; இப்போதே நடவடிக்கை எடுங்கள்.' },
      sms: { en: 'CloseTheLoop: twice overdue at {plant}, at {place}. The issue {title} is still open. Severity: {severity}. Act on it now.', hi: 'CloseTheLoop: {plant} में दोगुना समय निकल गया: {place} पर {title} अब भी खुली है। गंभीरता: {severity}। अभी कार्रवाई करें।', mr: 'CloseTheLoop: {plant} मध्ये दुप्पट मुदत संपली: {place} येथील {title} अजून उघडी आहे. तीव्रता: {severity}. आत्ताच कृती करा.', ta: 'CloseTheLoop: ஆலை {plant}: காலக்கெடு இருமடங்கு கடந்தது. இடம்: {place}. சிக்கல்: {title}. தீவிரம்: {severity}. இப்போதே நடவடிக்கை எடுங்கள்.' } },
    { id: 'ctl_issue_help', group: 'Issue', when: 'Someone answers "I need help", or hands an issue to the Lead on the phone', to: 'The level above: the Leads for an Operator\'s call, the Senior Lead for a Lead\'s', ways: ['whatsapp', 'sms'], buttons: ['ack'],
      vars: [['plant', 'The plant', 'DigitalPaani'], ['who', 'Who asked', 'Dheeraj Kumar'], ['title', 'The issue', 'DO low'], ['place', 'Where', 'AT-2 (Aeration Tank 2)'], ['severity', 'Its severity', 'Major']],
      body: { en: 'Help is needed at {plant}. The person asking is {who}, for {title} at {place}. Severity: {severity}. Call them or go there.',
        hi: 'प्लांट {plant} में मदद चाहिए: {who} ने {place} पर {title} के लिए मदद माँगी है। गंभीरता: {severity}। उन्हें फ़ोन करें या वहाँ जाएँ।',
        mr: 'प्लांट {plant} मध्ये मदत हवी आहे: {who} यांनी {place} येथील {title} साठी मदत मागितली आहे. तीव्रता: {severity}. त्यांना फोन करा किंवा तिथे जा.',
        ta: 'ஆலை {plant}: உதவி தேவை. உதவி கேட்டவர்: {who}. இடம்: {place}. சிக்கல்: {title}. தீவிரம்: {severity}. அவரை அழையுங்கள் அல்லது அங்கு செல்லுங்கள்.' },
      sms: { en: 'CloseTheLoop: help needed at {plant}. The person asking is {who}, for {title} at {place}. Severity: {severity}. Call them.', hi: 'CloseTheLoop: {plant} में मदद चाहिए: {who} ने {place} पर {title} के लिए मदद माँगी। गंभीरता: {severity}। फ़ोन करें।', mr: 'CloseTheLoop: {plant} मध्ये मदत हवी: {who} यांनी {place} येथील {title} साठी मदत मागितली. तीव्रता: {severity}. फोन करा.', ta: 'CloseTheLoop: ஆலை {plant}: உதவி தேவை. உதவி கேட்டவர்: {who}. இடம்: {place}. சிக்கல்: {title}. தீவிரம்: {severity}. அவரை அழையுங்கள் அல்லது அங்கு செல்லுங்கள்.' } },
    { id: 'ctl_issue_closed', group: 'Issue', when: 'A Major or an Emergency closes', to: 'Everyone who was told about it', ways: ['whatsapp', 'sms'], buttons: [],
      vars: [['plant', 'The plant', 'DigitalPaani'], ['title', 'The issue', 'DO low'], ['place', 'Where', 'AT-2 (Aeration Tank 2)'], ['how', 'How it closed, as a sentence without its full stop', '@closed_cause|who=Dheeraj Kumar|time=Thu 29 Oct, 11:40|cause=Diffusers fouled or blocked']],
      body: { en: 'Closed at {plant}, at {place}. The issue was {title}. What happened: {how}. Nothing more is needed from you.',
        hi: 'प्लांट {plant} में बंद हुई: {place} पर {title}। क्या हुआ: {how}। अब आपको कुछ करने की ज़रूरत नहीं है।',
        mr: 'प्लांट {plant} मध्ये बंद झाली: {place} येथील {title}. काय झाले: {how}. आता तुम्हाला काही करण्याची गरज नाही.',
        ta: 'ஆலை {plant}: சிக்கல் மூடப்பட்டது. இடம்: {place}. சிக்கல்: {title}. என்ன நடந்தது: {how}. இனி நீங்கள் எதுவும் செய்யத் தேவையில்லை.' },
      sms: { en: 'CloseTheLoop: closed at {plant}, at {place}. The issue was {title}. What happened: {how}. Nothing more is needed.', hi: 'CloseTheLoop: {plant} में बंद हुई: {place} पर {title}। क्या हुआ: {how}। अब कुछ करने की ज़रूरत नहीं।', mr: 'CloseTheLoop: {plant} मध्ये बंद झाली: {place} येथील {title}. काय झाले: {how}. आता काही करण्याची गरज नाही.', ta: 'CloseTheLoop: ஆலை {plant}: மூடப்பட்டது. இடம்: {place}. சிக்கல்: {title}. என்ன நடந்தது: {how}. இனி எதுவும் தேவையில்லை.' } },
    { id: 'ctl_day_morning', group: 'The day\'s work', when: 'Each morning, when there is something to do', to: 'Operator', ways: ['whatsapp', 'sms'], buttons: ['open'],
      vars: [['plant', 'The plant', 'DigitalPaani'], ['n_today', 'Places with work due from this morning until the next', '4'], ['n_left', 'Other places, with only work left from before this morning', '1'], ['n_issues', 'Issues open', '2'], ['first', 'Where to start: the place on the most critical process, and among equals the one waiting longest', 'MBBR-1 (Bioreactor 1)']],
      body: { en: 'Today at {plant}. Places with work due: {n_today}. Left from before: {n_left}. Open issues: {n_issues}. Start with {first}. The full list is in the app.',
        hi: 'आज प्लांट {plant} में। काम वाली जगहें: {n_today}। पहले का बचा: {n_left}। खुली समस्याएँ: {n_issues}। शुरुआत की जगह: {first}। पूरी सूची ऐप में है।',
        mr: 'आज प्लांट {plant} मध्ये. काम असलेली ठिकाणे: {n_today}. आधीचे राहिलेले: {n_left}. उघड्या समस्या: {n_issues}. सुरुवातीचे ठिकाण: {first}. पूर्ण यादी ॲपमध्ये आहे.',
        ta: 'இன்று ஆலை {plant}. பணி உள்ள இடங்கள்: {n_today}. முந்தையவை மீதம்: {n_left}. திறந்த சிக்கல்கள்: {n_issues}. முதலில் செல்ல வேண்டிய இடம்: {first}. முழுப் பட்டியல் ஆப்பில் உள்ளது.' },
      sms: { en: 'CloseTheLoop: today at {plant}. Places with work due: {n_today}. Left from before: {n_left}. Open issues: {n_issues}. Start with {first}, then the rest.', hi: 'CloseTheLoop: आज {plant} में। काम वाली जगहें: {n_today}। पहले का बचा: {n_left}। खुली समस्याएँ: {n_issues}। शुरुआत की जगह {first} है।', mr: 'CloseTheLoop: आज {plant} मध्ये. काम असलेली ठिकाणे: {n_today}. आधीचे राहिलेले: {n_left}. उघड्या समस्या: {n_issues}. सुरुवातीचे ठिकाण {first} आहे.', ta: 'CloseTheLoop: இன்று ஆலை {plant}. பணி உள்ள இடங்கள்: {n_today}. முந்தையவை மீதம்: {n_left}. திறந்த சிக்கல்கள்: {n_issues}. முதல் இடம் {first} ஆகும்.' } },
    { id: 'ctl_day_afternoon', group: 'The day\'s work', when: 'Each afternoon, only when work that fell due earlier that day is not done', to: 'Operator', ways: ['whatsapp', 'sms'], buttons: ['open'],
      vars: [['plant', 'The plant', 'DigitalPaani'], ['n_left', 'Places whose work fell due earlier today and is not done', '2'], ['first', 'The one waiting longest', 'SC-1 (Secondary clarifier)']],
      body: { en: 'Afternoon check for {plant}. Places past their time today: {n_left}. Next is {first}. The list is in the app.',
        hi: 'दोपहर की जाँच, प्लांट {plant}। आज जिन जगहों का समय निकल गया: {n_left}। अगली जगह: {first}। सूची ऐप में है।',
        mr: 'दुपारची तपासणी, प्लांट {plant}. आज वेळ निघून गेलेली ठिकाणे: {n_left}. पुढचे ठिकाण: {first}. यादी ॲपमध्ये आहे.',
        ta: 'ஆலை {plant}: மதியச் சரிபார்ப்பு. இன்று நேரம் கடந்த இடங்கள்: {n_left}. அடுத்த இடம்: {first}. பட்டியல் ஆப்பில் உள்ளது.' },
      sms: { en: 'CloseTheLoop: afternoon check for {plant}. Places past their time today: {n_left}. Next is {first}, then the rest.', hi: 'CloseTheLoop: दोपहर की जाँच, प्लांट {plant}। आज समय निकली जगहें: {n_left}। अगली जगह {first} है।', mr: 'CloseTheLoop: दुपारची तपासणी, प्लांट {plant}. आज वेळ गेलेली ठिकाणे: {n_left}. पुढचे ठिकाण {first} आहे.', ta: 'CloseTheLoop: ஆலை {plant}: மதியச் சரிபார்ப்பு. இன்று நேரம் கடந்த இடங்கள்: {n_left}. அடுத்த இடம் {first} ஆகும்.' } },
    { id: 'ctl_work_late', group: 'The day\'s work', when: 'A place has work that became late: in the next morning message, or the same afternoon for a Critical process. Once for each place', to: 'Lead', ways: ['whatsapp', 'sms'], buttons: ['open'],
      vars: [['plant', 'The plant', 'DigitalPaani'], ['n_late', 'Places with late work, in all', '2'], ['first', 'The places added since the last message: up to two by name, then "and n more"', 'MBBR-1 (Bioreactor 1), SC-1 (Secondary clarifier)']],
      body: { en: 'Late work at {plant}. Places waiting: {n_late}. Added today: {first}. Open the app to see them.',
        hi: 'प्लांट {plant} में काम देर से चल रहा है। बाकी जगहें: {n_late}। आज जुड़ी जगह: {first}। ऐप में देखें।',
        mr: 'प्लांट {plant} मध्ये काम उशिरा चालले आहे. बाकी ठिकाणे: {n_late}. आज वाढलेले ठिकाण: {first}. ॲपमध्ये पहा.',
        ta: 'ஆலை {plant}: பணி தாமதமாகிறது. நிலுவையில் உள்ள இடங்கள்: {n_late}. இன்று சேர்ந்த இடம்: {first}. ஆப்பில் பாருங்கள்.' },
      sms: { en: 'CloseTheLoop: late work at {plant}. Places waiting: {n_late}. Added today: {first}. See the app.', hi: 'CloseTheLoop: {plant} में काम देर से। बाकी जगहें: {n_late}। आज जुड़ी जगह: {first}। ऐप देखें।', mr: 'CloseTheLoop: {plant} मध्ये काम उशिरा. बाकी ठिकाणे: {n_late}. आज वाढलेले ठिकाण: {first}. ॲप पहा.', ta: 'CloseTheLoop: ஆலை {plant}: பணி தாமதம். நிலுவை இடங்கள்: {n_late}. இன்று சேர்ந்த இடம்: {first}. ஆப்பைப் பாருங்கள்.' } },
    { id: 'ctl_work_twice_late', group: 'The day\'s work', when: 'A place has work that became twice late: in the next morning message. Once for each place', to: 'Senior Lead', ways: ['whatsapp', 'sms'], buttons: ['open'],
      vars: [['plant', 'The plant', 'DigitalPaani'], ['n', 'Places with work twice late, in all', '1'], ['first', 'The places added since the last message: up to two by name, then "and n more"', 'MBBR-1 (Bioreactor 1)']],
      body: { en: 'Work is twice late at {plant}. Places still waiting: {n}. Added today: {first}. Open the app to see them.',
        hi: 'प्लांट {plant} में काम दोगुनी देर से चल रहा है। अब तक बाकी जगहें: {n}। आज जुड़ी जगह: {first}। ऐप में देखें।',
        mr: 'प्लांट {plant} मध्ये काम दुप्पट उशिरा चालले आहे. अजून बाकी ठिकाणे: {n}. आज वाढलेले ठिकाण: {first}. ॲपमध्ये पहा.',
        ta: 'ஆலை {plant}: பணி இருமடங்கு தாமதமாகிறது. இன்னும் நிலுவையில் உள்ள இடங்கள்: {n}. இன்று சேர்ந்த இடம்: {first}. ஆப்பில் பாருங்கள்.' },
      sms: { en: 'CloseTheLoop: work is twice late at {plant}. Places still waiting: {n}. Added today: {first}. See the app.', hi: 'CloseTheLoop: {plant} में काम दोगुनी देर से। अब तक बाकी जगहें: {n}। आज जुड़ी जगह: {first}। ऐप देखें।', mr: 'CloseTheLoop: {plant} मध्ये काम दुप्पट उशिरा. अजून बाकी ठिकाणे: {n}. आज वाढलेले ठिकाण: {first}. ॲप पहा.', ta: 'CloseTheLoop: ஆலை {plant}: பணி இருமடங்கு தாமதம். நிலுவை இடங்கள்: {n}. இன்று சேர்ந்த இடம்: {first}. ஆப்பைப் பாருங்கள்.' } },
    { id: 'ctl_task_raised', group: 'The day\'s work', when: 'A reading raises a task', to: 'Operator', ways: ['whatsapp', 'sms'], buttons: ['open'],
      vars: [['plant', 'The plant', 'DigitalPaani'], ['task', 'The task, with the tag of its equipment where the place is its process', 'Clean the blower intake filters, BL-1'], ['place', 'Where: the place the day\'s list shows it under', 'AT-1 (Aeration Tank 1)'], ['reading', 'What was read', '@past_line|name=Motor current|value=45 A|band=Caution']],
      body: { en: 'Work is needed at {plant}, at {place}. The task: {task}. Details: {reading}. Do it today and mark it done in the app.',
        hi: 'प्लांट {plant} में काम चाहिए: {place} पर {task}। विवरण: {reading}। इसे आज करें और ऐप में पूरा दर्ज करें।',
        mr: 'प्लांट {plant} मध्ये काम हवे आहे: {place} येथे {task}. तपशील: {reading}. ते आज करा आणि ॲपमध्ये पूर्ण झाल्याची नोंद करा.',
        ta: 'ஆலை {plant}: பணி தேவை. இடம்: {place}. பணி: {task}. விவரம்: {reading}. இதை இன்றே செய்து, ஆப்பில் முடிந்ததாகக் குறியுங்கள்.' },
      sms: { en: 'CloseTheLoop: work is needed at {plant}, at {place}. The task: {task}. Do it today.', hi: 'CloseTheLoop: {plant} में काम चाहिए: {place} पर {task}। इसे आज करें।', mr: 'CloseTheLoop: {plant} मध्ये काम हवे: {place} येथे {task}. ते आज करा.', ta: 'CloseTheLoop: ஆலை {plant}: பணி தேவை. இடம்: {place}. பணி: {task}. இன்றே செய்யுங்கள்.' } },
    { id: 'ctl_welcome', group: 'Account', when: 'A person\'s phone is verified for a plant', to: 'That person', ways: ['whatsapp', 'sms'], buttons: [],
      vars: [['plant', 'The plant', 'DigitalPaani'], ['role', 'Their role, in their language', 'Operator']],
      body: { en: 'This number is now set to get plant messages for {plant} from CloseTheLoop, as {role}. Reply STOP to stop them.',
        hi: 'इस नंबर पर अब प्लांट {plant} के संदेश CloseTheLoop से आएँगे। आपकी भूमिका: {role}। इन्हें बंद करने के लिए STOP लिखकर भेजें।',
        mr: 'या नंबरवर आता प्लांट {plant} चे संदेश CloseTheLoop कडून येतील. तुमची भूमिका: {role}. ते थांबवण्यासाठी STOP लिहून पाठवा.',
        ta: 'இந்த எண்ணுக்கு இனி ஆலை {plant} தொடர்பான செய்திகள் CloseTheLoop இலிருந்து வரும். உங்கள் பொறுப்பு: {role}. அவற்றை நிறுத்த STOP என்று அனுப்புங்கள்.' },
      sms: { en: 'CloseTheLoop: this number now gets plant messages for {plant} as {role}. Reply STOP to stop.', hi: 'CloseTheLoop: इस नंबर पर अब प्लांट {plant} के संदेश आएँगे। आपकी भूमिका: {role}। बंद करने के लिए STOP भेजें।', mr: 'CloseTheLoop: या नंबरवर आता प्लांट {plant} चे संदेश येतील. तुमची भूमिका: {role}. थांबवण्यासाठी STOP पाठवा.', ta: 'CloseTheLoop: இந்த எண்ணுக்கு ஆலை {plant} செய்திகள் வரும். உங்கள் பொறுப்பு: {role}. நிறுத்த STOP அனுப்புங்கள்.' } },
  ];
  /* a phone call: what is said, twice, and the two keys. One voice a language */
  const VOICE = { id: 'ctl_call_emergency', group: 'Issue', when: 'An Emergency opens', to: 'Operator, Lead, Senior Lead', ways: ['call'],
    vars: [['plant', 'The plant', 'DigitalPaani'], ['title', 'The issue', 'No blower running'], ['place', 'Where, said as words', 'M B B R 1, Bioreactor 1']],
    say: { en: 'This is CloseTheLoop for {plant}. Emergency. {title} at {place}. Go there now and make the place safe.', hi: 'यह प्लांट {plant} के लिए CloseTheLoop है। आपातकाल। {place} पर {title}। अभी वहाँ जाएँ और जगह सुरक्षित करें।', mr: 'हे प्लांट {plant} साठी CloseTheLoop आहे. आणीबाणी. {place} येथे {title}. आत्ताच तिथे जा आणि जागा सुरक्षित करा.', ta: 'இது ஆலை {plant} தொடர்பான CloseTheLoop அழைப்பு. அவசரநிலை. இடம்: {place}. சிக்கல்: {title}. இப்போதே அங்கு சென்று இடத்தைப் பாதுகாப்பாக்குங்கள்.' },
    keys: { en: 'Press 1 if you are on it. Press 2 if you need help.', hi: 'अगर आप इस पर काम शुरू कर रहे हैं तो 1 दबाएँ। मदद चाहिए तो 2 दबाएँ।', mr: 'तुम्ही यावर काम सुरू करत असाल तर 1 दाबा. मदत हवी असेल तर 2 दाबा.', ta: 'நீங்கள் இதில் பணியைத் தொடங்கினால் 1 ஐ அழுத்துங்கள். உதவி தேவை என்றால் 2 ஐ அழுத்துங்கள்.' },
    voices: { en: 'Polly.Aditi', hi: 'Polly.Aditi', mr: 'Google.mr-IN-Standard-A', ta: 'Google.ta-IN-Standard-C' }, locale: { en: 'en-IN', hi: 'hi-IN', mr: 'mr-IN', ta: 'ta-IN' } };
  /* email: for the people the table tells by email. English only for now, with every value in English */
  const ESAMPLE = { plant: 'DigitalPaani', severity: 'Major', title: 'DO low', place: 'AT-2 (Aeration Tank 2)', reading: 'Dissolved oxygen 0.9 mg/L, limit 1.0 mg/L', opened: 'Thu 29 Oct, 07:40', since: 'Thu 29 Oct, 07:40', closed: 'Thu 29 Oct, 11:40', clock: 'Start within 8 hours, fix within 1 day.', fix: '1 day', state: 'Dheeraj Kumar started it on Thu 29 Oct, 07:50', how: 'Fixed and closed by Dheeraj Kumar on Thu 29 Oct, 11:40. Cause: Diffusers fouled or blocked', date: 'Fri 30 Oct', n: '3', lines: 'DO low at AT-1 (Aeration Tank 1)\nMotor current high at BL-2 (Air Blower 2) (2 times)\nSludge blanket high at SC-1 (Secondary clarifier)', link: 'https://…' };
  const EMAIL = [
    { id: 'ctl_email_issue_opened', group: 'Issue', when: 'An issue opens or becomes more severe, for a role told by email', to: 'Lead and Senior Lead (Minor); Operator and Lead (Caution, when the morning list is off)', vars: ['plant', 'severity', 'title', 'place', 'reading', 'opened', 'since', 'clock', 'link'],
      subject: '{severity} issue at {plant}: {title} at {place}', body: '{title} at {place}, {plant}.\n\nOpened: {opened}\nSeverity: {severity}, since {since}\nDetails: {reading}\n{clock}\n\nOpen the issue: {link}' },
    { id: 'ctl_email_issue_overdue', group: 'Issue', when: 'An issue is overdue', to: 'Site Admin, Client viewer', vars: ['plant', 'severity', 'title', 'place', 'opened', 'fix', 'state', 'link'],
      subject: 'Overdue at {plant}: {title} at {place} is not fixed', body: '{title} at {place}, {plant}, is {severity} and was not fixed within {fix}.\n\nOpened: {opened}\nWhere it stands: {state}\n\nThe plant team has been told again. Open the issue: {link}' },
    { id: 'ctl_email_issue_closed', group: 'Issue', when: 'A Major or an Emergency closes, for a person reached only by email', to: 'Site Admin, Client viewer', vars: ['plant', 'title', 'place', 'how', 'opened', 'closed', 'link'],
      subject: 'Closed at {plant}: {title} at {place}', body: '{title} at {place}, {plant}, is closed.\n\nWhat happened: {how}\nOpened: {opened}\nClosed: {closed}\n\nThe record: {link}' },
    { id: 'ctl_email_caution_list', group: 'Issue', when: 'Each morning, when a Caution opened since the last list', to: 'Operator, Lead', vars: ['plant', 'date', 'n', 'lines', 'link'],
      subject: 'Readings to watch at {plant}, {date}: {n}', body: 'Readings past their Caution line at {plant} since the last list: {n}\n\n{lines}\n\nA Caution has no clock, and nobody is chased. See them: {link}' },
  ];
  const BY = {}; LIST.forEach((m) => { BY[m.id] = m; }); BY[VOICE.id] = VOICE; EMAIL.forEach((m) => { BY[m.id] = m; });
  const get = (id) => BY[id] || null;
  /* the values a text uses (an SMS is its own template and uses fewer). Their numbers come from order(), text by text */
  const used = (m, way) => { const all = (m.vars || []).map((v) => (Array.isArray(v) ? v[0] : v)); if (way !== 'sms' || !m.sms) return all; const t = m.sms.en; return all.filter((k) => t.includes(`{${k}}`)); };
  const names = (m, way) => used(m, way);
  /* sample values, with the words the sender would send in the reader's language: lengths of time, the severity, the role, and the
     small sentences from SAY */
  /* the name of each role, for the value {role} of the welcome message: the words the phone screens use */
  const ROLE = { Operator: { hi: 'ऑपरेटर', mr: 'ऑपरेटर', ta: 'ஆபரேட்டர்' }, Lead: { hi: 'लीड', mr: 'लीड', ta: 'லீட்' }, 'Senior Lead': { hi: 'सीनियर लीड', mr: 'सीनियर लीड', ta: 'சீனியர் லீட்' }, 'Site Admin': { hi: 'साइट एडमिन', mr: 'साइट ॲडमिन', ta: 'தள நிர்வாகி' }, 'Client viewer': { hi: 'क्लाइंट', mr: 'क्लायंट', ta: 'வாடிக்கையாளர்' } };
  const role = (name, lang) => (lang && lang !== 'en' && ROLE[name] && ROLE[name][lang]) || name;
  /* a day and a time, for the reader. English: Thu 29 Oct, 07:40. Hindi, Marathi and Tamil: 29/10, 07:40, in figures, so nobody has to
     read an English month. The plants keep Indian time */
  const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']; const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']; const p2 = (x) => String(x).padStart(2, '0');
  function when(ms, lang, dayOnly) { if (ms == null || !isFinite(ms)) return ''; const d = new Date(+ms + 19800000); const day = !lang || lang === 'en' ? `${WD[d.getUTCDay()]} ${d.getUTCDate()} ${MON[d.getUTCMonth()]}` : `${p2(d.getUTCDate())}/${p2(d.getUTCMonth() + 1)}`; return dayOnly ? day : `${day}, ${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`; }
  /* a sample written the English way, said the reader's way */
  const DATE_RE = /^(?:Sun|Mon|Tue|Wed|Thu|Fri|Sat) (\d{1,2}) (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)(?:, (\d\d:\d\d))?$/;
  const locDate = (x, lang) => { if (!lang || lang === 'en') return x; const k = DATE_RE.exec(String(x)); return k ? `${p2(k[1])}/${p2(MON.indexOf(k[2]) + 1)}${k[3] ? ', ' + k[3] : ''}` : x; };
  const hoursOf = (x) => { const k = /^([\d.]+) (hour|hours|day|days|min)$/.exec(String(x)); return k ? (k[2] === 'min' ? +k[1] / 60 : /^day/.test(k[2]) ? +k[1] * 24 : +k[1]) : null; };
  const sentence = (x, lang) => { const ps = String(x).slice(1).split('|'); const vars = {}; ps.slice(1).forEach((p) => { const i = p.indexOf('='); vars[p.slice(0, i)] = locDate(p.slice(i + 1), lang); }); if (vars.band) { const c = Object.keys(SEV).find((k) => SEV[k].en === vars.band); if (c) vars.band = sev(c, lang); } return say(ps[0], lang, vars); };
  const sampleVars = (m, lang) => { const L = lang || 'en'; const o = {}; (m.vars || []).forEach((v) => { if (!Array.isArray(v)) return; let x = v[2];
    if (String(x).charAt(0) === '@') x = sentence(x, L);
    else if (L !== 'en') { if (v[0] === 'severity') { const c = Object.keys(SEV).find((k) => SEV[k].en === x); if (c) x = sev(c, L); } else if (v[0] === 'start' || v[0] === 'fix') { const h = hoursOf(x); if (h != null) x = dur(h, L); } else if (v[0] === 'role' && ROLE[x] && ROLE[x][L]) x = ROLE[x][L]; else x = locDate(x, L); }
    o[v[0]] = x; }); return o; };
  /* vars = null draws the sample (the User Center's Messages view). With vars given, nothing is ever filled from a sample: a value
     that is missing shows as a dash, so a screen can never show another plant's sample as if it had been sent */
  function render(id, vars, lang, way) {
    const m = get(id); if (!m) return null; const L = lang || 'en'; const real = !!vars; const miss = real ? '…' : null;
    if (m.say) { const v = real ? vars : sampleVars(m, L); return { id, body: fill(m.say[L] || m.say.en, v, miss) + ' ' + (m.keys[L] || m.keys.en), buttons: [], voice: true }; }
    if (m.subject) { const v = real ? vars : ESAMPLE; return { id, subject: fill(m.subject, v, miss), body: fill(m.body, v, miss), buttons: [], email: true }; }
    const v = real ? vars : sampleVars(m, L); const src = way === 'sms' && m.sms ? m.sms : m.body;
    return { id, body: fill(src[L] || src.en, v, miss), buttons: way === 'sms' ? [] : (m.buttons || []).map((b) => ({ id: b, text: (BTN[b] && (BTN[b][L] || BTN[b].en)) || b })) };
  }
  const sample = (id, lang, way) => render(id, null, lang, way);
  /* the body as WhatsApp and Twilio want it: {{1}}, {{2}}, … in the order the values are listed */
  /* the values of one text in the order that text uses them. A translation may put its values in another order than English does, and
     a template is numbered in the order of its own text, so the numbers of one message can differ from language to language */
  function order(m, lang, way) { const src = way === 'sms' && m.sms ? m.sms : m.body; const t = String((src && (src[lang || 'en'] || src.en)) || ''); const all = used(m, way); const seen = []; t.replace(/\{([a-z_]+)\}/g, (x, k) => { if (all.includes(k) && !seen.includes(k)) seen.push(k); return x; }); all.forEach((k) => { if (!seen.includes(k)) seen.push(k); }); return seen; }
  function numbered(id, lang, way) { const m = get(id); if (!m || !m.body) return null; const ns = order(m, lang, way); const src = way === 'sms' && m.sms ? m.sms : m.body; return String(src[lang || 'en'] || src.en).replace(/\{([a-z_]+)\}/g, (x, k) => { const i = ns.indexOf(k); return i < 0 ? x : `{{${i + 1}}}`; }); }
  /* which message a moment of an issue is. rid is the row of the User Center's table (operator, lead, senior, siteadmin, client) */
  function forIssue(step, cls, how, rid) {
    const h = String(how || ''); const email = /email/.test(h); const st = step || 'now'; const client = rid === 'client' || /client/i.test(String(rid || ''));
    if (h === 'phone call') return cls === 'emergency' && (st === 'now' || st === 'up') ? VOICE.id : null;   /* the one script there is */
    if (st === 'closed') return email ? 'ctl_email_issue_closed' : 'ctl_issue_closed';
    if (h === 'morning email') return 'ctl_email_caution_list';
    if (st === 'fix') return email ? 'ctl_email_issue_overdue' : 'ctl_issue_overdue';
    if (email) return st === 'now' || st === 'up' ? 'ctl_email_issue_opened' : null;   /* no email exists for the other moments, and the User Center does not offer one */
    if (st === 'help') return 'ctl_issue_help';
    if (st === 'start') return 'ctl_issue_not_started';
    if (st === 'twice') return 'ctl_issue_twice_overdue';
    if (cls === 'emergency' && client) return 'ctl_emergency_client';
    if (st === 'up') return client ? null : 'ctl_issue_stepped_up';
    if (cls === 'emergency') return 'ctl_emergency_opened';
    if (cls === 'major') return 'ctl_issue_opened_major';
    if (cls === 'minor') return 'ctl_issue_opened_minor';
    return null;
  }
  const forDay = (slot, role) => (slot === 'raised' ? 'ctl_task_raised' : role === 'senior' ? 'ctl_work_twice_late' : role === 'lead' ? 'ctl_work_late' : slot === 'afternoon' ? 'ctl_day_afternoon' : 'ctl_day_morning');
  /* the moments of an issue that have an email: the User Center offers Email only for these */
  const EMAIL_STEPS = ['now', 'fix'];
  const escH = (x) => String(x == null ? '' : x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /* a message as it lands on a phone. acts: { ack: 'data-act…', help: … } makes its replies buttons that do something */
  function bubble(id, vars, lang, opts) {
    const o = opts || {}; const r = render(id, vars, lang, o.way); if (!r) return '';
    const btns = r.buttons.length ? `<div class="mb-btns">${r.buttons.map((b) => (o.acts && o.acts[b.id] ? `<button type="button" class="mb-btn" ${o.acts[b.id]}>${escH(b.text)}</button>` : `<span class="mb-btn">${escH(b.text)}</span>`)).join('')}</div>` : '';
    const kind = r.voice ? 'call' : r.email ? 'email' : o.way === 'sms' ? 'sms' : 'wa';
    return `<div class="mb mb-${kind}" lang="${escH(r.email ? 'en' : lang || 'en')}">${r.subject ? `<div class="mb-subj">${escH(r.subject)}</div>` : ''}<div class="mb-body">${escH(r.body).replace(/\n/g, '<br>')}</div>${btns}${o.foot ? `<div class="mb-foot">${escH(o.foot)}</div>` : ''}</div>`;
  }
  const api = { LANGS, LIST, VOICE, EMAIL, BTN, SEV, SAY, EMAIL_STEPS, get, render, sample, numbered, names, order, sampleVars, forIssue, forDay, dur, sev, role, ROLE, say, when, bubble };
  root.V8MSG = api; if (typeof module !== 'undefined' && module.exports) module.exports = api;
}(typeof window !== 'undefined' ? window : globalThis));
