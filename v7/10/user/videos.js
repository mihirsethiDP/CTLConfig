/* v7/10 · user/videos.js — the videos a fix step can show. Every one is real footage, found on YouTube on 18 December 2026 and
   played from YouTube in its own player: nothing is copied, cut or stored here. A job is one kind of hands-on work; it holds
   one video per language where one was found. lang is the spoken language as YouTube's own captions or the uploader's title
   give it ('' = not known, or no speech). tall marks a video filmed upright. by is the channel that published it.
   NOT YET DONE: nobody from operations has watched these. Each was picked from its title, its channel, its length and four
   still frames. Before any of them is shown to an operator at a plant, someone who knows the job has to watch it through.
   window.US_VIDEOS = { found, jobs: { key: { name, v: [{ id, s, lang, tall, by }] } } } */
(function () {
  'use strict';
  const J = {};
  const job = (key, name, v) => { J[key] = { key, name, v: v.map((x) => ({ id: x[0], s: x[1], lang: x[2], tall: !!x[3], by: x[4] })) }; };
  job('blower_filter', 'Cleaning a blower\'s intake filter', [['oyDtyaG8HHo', 60, 'hi', 1, 'delydays'], ['y-nn-5oA1rc', 149, '', 0, 'MR. ButingtingTV'], ['OykQBfEPmG8', 46, '', 1, 'Air Blower service vedha']]);
  job('blower_service', 'Opening and servicing an air blower', [['8xe6rfETqAU', 63, '', 0, 'Technical true work']]);
  job('belt', 'Checking and setting V-belt tension', [['OOwNkFPh89o', 39, 'hi', 1, '#Mechanical Maintenance'], ['m2inwbm9Q6E', 226, 'en', 0, 'Regal Rexnord'], ['ZMDF3lxM_rM', 19, '', 1, 'mp plant repering']]);
  job('blower_oil', 'Changing the oil in an air blower', [['FhKWAiezPUg', 60, 'hi', 1, 'Enviro Tech Support'], ['XyorcdjQ-4o', 125, '', 0, 'STARSPLAS'], ['VHkNYfsW3Rg', 73, '', 0, 'R&M Equipment Company']]);
  job('grease', 'Greasing a motor bearing with a grease gun', [['sf4IDPRoe3k', 19, '', 1, 'BD Factory Engineer'], ['b3HtunDVSko', 15, '', 1, 'Rajkhan777']]);
  job('bearing_replace', 'Changing a motor bearing', [['JijiLOloXpo', 289, 'hi', 0, 'The Three Electrician'], ['mcoElpkTkMY', 255, '', 0, 'Deva electric advisor']]);
  job('nrv', 'Opening and cleaning a non-return valve', [['-WLhMxiMTvg', 136, 'hi', 0, 'MEP with Ranjan 🔥'], ['S5Ba9KF4VWU', 55, '', 1, 'Imran Abbasi vlog']]);
  job('air_leak', 'Finding an air leak with soap water', [['neQVJ-0vKbU', 53, 'en', 0, 'Paul C']]);
  job('diffuser', 'Cleaning and changing diffusers', [['5VWly8ajT5c', 164, 'hi', 0, 'Technical Group'], ['OL-xYzMzrdQ', 111, 'en', 0, 'EDI (Environmental Dynamics International)'], ['B0cuIQztvfQ', 52, 'mr', 1, 'Ecomartrix Solutions']]);
  job('pump_lift', 'Clearing a choked sewage pump impeller', [['-N5HsL-beT0', 52, 'hi', 1, 'STP Guide by SUSBIO'], ['UFZFIkHLz3M', 134, 'en', 0, 'MyersCommercial']]);
  job('seal_oil', 'Checking the seal and oil of a sewage pump', [['HPtPnHQmI8o', 24, '', 1, 'Super Pump Solution']]);
  job('prime', 'Releasing an air lock and priming a pump', [['aVO7jk1Xj-E', 26, 'hi', 1, 'Utility plant expert'], ['6T1GUEflonw', 58, 'ta', 1, 'Electrical Time Salem'], ['WdtFHmr9VHI', 11, '', 1, 'Chemklub India']]);
  job('mech_seal', 'Changing a pump\'s mechanical seal', [['dZj91s94Z1A', 241, 'hi', 0, 'Technical samay'], ['4UEgipXL86c', 59, '', 1, 'SK all types motor and pump repairing']]);
  job('alignment', 'Aligning a pump with its motor', [['4Reqd8Q47v4', 185, 'hi', 0, 'Vijay Engineering and Machinery Pvt Ltd'], ['95Bq9zbwO1Y', 306, 'en', 0, 'R L Deppmann Co']]);
  job('impeller_replace', 'Changing a pump impeller', [['nkiV4WWzp6Q', 21, '', 1, 'F. A technical'], ['oDMTVblKH0s', 228, 'en', 0, 'KIRIS SYSTEM']]);
  job('pc_pump', 'Changing the stator and rotor of a screw pump', [['qmAHf1lEGfQ', 328, '', 0, 'PCM | keep it moving - Progressing Cavity Pumps'], ['bt0R3CJipZ4', 36, 'en', 0, 'NETZSCH Pumps & Systems UK']]);
  job('float', 'Testing a level float', [['nFE3IKAb2j0', 247, 'hi', 0, 'Electrical Trainer'], ['aOMo5dExhKk', 39, 'en', 0, 'Habitation Investigation']]);
  job('dosing_diaphragm', 'Changing a dosing pump diaphragm', [['BHh_xGmdCRg', 233, 'hi', 0, 'Engineering Guruji'], ['73dn4-x8i7I', 60, 'en', 1, 'Valin Corporation']]);
  job('dosing_cal', 'A drawdown test on a dosing pump', [['SZanM6K-lrQ', 10, '', 1, 'Roc Yao']]);
  job('chem_transfer', 'Moving a chemical with a drum pump', [['lv8zvUFzujc', 61, 'en', 0, 'Bürkle GmbH']]);
  job('probe_clean', 'Cleaning a probe', [['qnE_VRSJVso', 48, 'hi', 1, 'delydays'], ['ItHSywoHtNQ', 182, 'en', 0, 'Delfino Environmental Technology'], ['Xc-BDitGvVA', 31, '', 1, 'delydays']]);
  job('ph_cal', 'Calibrating a pH meter with buffers', [['bwY-YUvHa0c', 300, 'hi', 0, 'Jabra Fan'], ['u33-uMC5CzQ', 217, 'en', 0, 'Science etc'], ['vQheUcjIcdk', 59, 'ta', 1, 'Learn with JRTS']]);
  job('do_probe', 'Cleaning a DO probe in the basin', [['Hu5t2il05GI', 23, '', 1, 'Operator Master']]);
  job('do_cal', 'Calibrating a DO sensor', [['ZLF7nwvP85E', 151, 'en', 0, 'InsiteIG']]);
  job('do_read', 'Reading DO with a handheld meter', [['1svCIZH-G7A', 25, '', 1, 'technology dongdao']]);
  job('sv30', 'The SV30 settling test', [['jhoRHHesMEk', 48, '', 1, 'AquaZone'], ['dr7NFOg305E', 41, 'en', 0, 'archereng'], ['rtCv5h_2iQg', 36, '', 1, 'BLC__ creation809']]);
  job('jar_test', 'A jar test', [['yeVnvbpdQGU', 282, 'hi', 0, 'Kishan Aswal | EHS Technical'], ['eB_tBd4CyNY', 48, 'en', 1, 'HydroIngénieur']]);
  job('screen_run', 'A mechanical screen running as it should', [['a_UjW9CUk24', 35, '', 1, 'Transcend Cleantec Pvt. Ltd'], ['JZEy8IYT-yA', 69, '', 0, 'Headworks International Inc.']]);
  job('chain', 'Setting the slack of a drive chain', [['11jeGsqjmYY', 270, 'en', 0, 'SAIT Millwright']]);
  job('conveyor_belt', 'Tracking a conveyor belt', [['VUD-E-L76Rg', 32, 'hi', 0, 'A1 Conveyors']]);
  job('tube_clean', 'Hosing a tube settler', [['qFQgsp42HSs', 24, '', 1, 'Aquasust Water Treatment Solution']]);
  job('clarifier_clean', 'Cleaning a clarifier and its launders', [['UriS3eBpz5M', 18, 'hi', 1, 'Mr Technical Support'], ['dmoU_rj8Z1A', 98, '', 1, 'All in one BD']]);
  job('scraper', 'Servicing a clarifier scraper drive', [['qHxzllZ_i1A', 15, 'hi', 1, 'Power plant knowledge']]);
  job('gear_oil', 'Checking the oil level of a gearbox', [['OxCihdodk2I', 29, '', 1, 'KNOWLEDGE GURUKUL']]);
  job('valve', 'Freeing and servicing a gate valve', [['9VQv8kS09RQ', 331, 'hi', 0, 'Engineering Guruji'], ['uj_Ipn0LSWs', 19, '', 1, 'E-Tech Dharmendra']]);
  job('blanket', 'Measuring the sludge blanket depth', [['7egT1RMRhXU', 233, 'en', 0, 'Rural Community Assistance Partnership - RCAP'], ['sEAptAJJ07s', 86, '', 0, 'Whirl-Pak']]);
  job('backwash', 'Backwash, rinse and service on a filter', [['SBlS6FqxVso', 294, 'hi', 0, 'Deepak Vlogs'], ['9mRpRiB6Wz4', 147, 'ta', 1, 'NABEL AQUA WATER FILTER'], ['zXkdhdax0EE', 60, '', 1, 'Tech electrical'], ['_Z9D7yjQuJI', 20, 'hi', 1, 'Indian Technical Badshah']]);
  job('softener', 'Regenerating a softener with salt', [['LBFa8-4jtws', 30, 'hi', 1, 'Indian Technical Badshah'], ['R14BBEIacCA', 116, 'en', 0, 'Jackie Miles'], ['fwcjQcRqXTs', 55, 'ta', 1, 'H2O SOLUTIONS'], ['0OXd9e_PxSU', 416, '', 0, 'Pani Wale Sharmaji']]);
  job('cartridge', 'Changing a cartridge filter', [['ofHVWDEzz-Y', 13, '', 1, 'RO plant operator']]);
  job('ro_cip', 'Chemical cleaning of RO membranes', [['DJojfQDdgIQ', 55, 'hi', 1, 'A filter wala official'], ['MXAPJeBoCRs', 60, 'ta', 1, 'MPR RO Service'], ['xZl9WO1C-BI', 24, '', 1, 'Bhojpuriya Puneet']]);
  job('mbr_cip', 'Chemical cleaning of MBR membranes', [['NQjv-OPj8Zo', 40, 'hi', 1, 'delydays'], ['zxaj5j_wf8Q', 189, 'en', 0, 'GreenTech Media'], ['tSuLv0IEsN8', 45, '', 1, 'SPERTA - MBR Membrane Manufacturer']]);
  job('uv', 'Changing a UV lamp and cleaning its sleeve', [['qta58Z5Q2Ek', 93, 'en', 0, 'EPS Group'], ['tr20AnZnh9c', 34, '', 1, 'Emma Deng']]);
  job('tonner', 'Connecting a chlorine tonner', [['A9aTbWrdtfE', 44, 'hi', 1, 'Ashok Kumar'], ['nl8KrbbceYY', 269, '', 0, 'WanganuiCouncil'], ['VDcFrEqnatQ', 133, '', 0, 'Power Plant - Stories']]);
  job('cl_leak', 'Finding a chlorine leak with ammonia', [['HN28w-cSgz4', 15, '', 1, 'Lalit Kumar'], ['wEKkOwbstZI', 29, '', 1, 'Electric X ⚡']]);
  job('oil_skimmer', 'Fitting the wiper on a belt skimmer', [['1nkuZ_9rw9M', 32, '', 0, 'vm bellad'], ['yaB4XGuT_tU', 75, 'en', 0, 'ZebraSkimmersCorp']]);
  job('filter_press', 'Changing a filter press cloth', [['sU4BFhpfC68', 48, 'hi', 1, 'delydays'], ['DIXgzVSCECE', 48, 'en', 0, 'Albax, Inc.'], ['GGEAYHE22UU', 57, '', 0, 'Uniwin Filter Press']]);
  job('compressor', 'Servicing an air compressor', [['772m4VIjbvQ', 31, 'en', 1, 'ScrewComParts'], ['TnUNt_Xo2Lc', 16, '', 1, 'Auto Mechanic in saudi arabia.']]);
  job('cooling_tower', 'Cleaning a cooling tower', [['1IouuSCz0N4', 67, '', 1, 'Mechanicallyincleyend'], ['Ba4Wlu4EHPI', 447, 'en', 0, 'Tower Water']]);
  job('loto', 'Lock-out and tag-out', [['oExsdV8x3-c', 194, 'en', 0, 'TRADESAFE']]);
  job('overload', 'Resetting an overload relay', [['m5ZcQ_HYQ1A', 23, 'hi', 1, 'mr education'], ['oGzOw2-bxyk', 16, 'en', 1, 'Jude master electro tech']]);
  job('megger', 'A megger test on a motor', [['-bvbnhcEDR8', 240, 'hi', 0, 'E_Skill'], ['PTG9ypsyOoM', 276, 'ta', 0, 'Electric World Tamil'], ['dJW9JYqk0rQ', 218, '', 0, 'PLC Programming Tutorials Tips and Tricks']]);
  job('phases', 'Checking three-phase voltage with a multimeter', [['RgqupzuNJp8', 20, 'hi', 1, 'Sanjay Electrical Skills'], ['qpeMHPHBS8E', 11, '', 1, 'ExPlorEr -Tech']]);
  job('dg', 'Changing over between mains and DG', [['K_StsmPb7og', 330, 'hi', 0, 'Skilled Hindustan']]);
  job('confined', 'Testing the air with a gas detector', [['tk7Ig2GsWNU', 305, 'hi', 0, 'Time for Tricks']]);
  job('rotameter', 'Reading a rotameter', [['fN72OeWPkk0', 15, '', 1, 'Shiv Om'], ['djnLQqInsjk', 57, '', 0, 'instrument mechanics nsti mumbai']]);
  job('foam', 'Dealing with foam on an aeration tank', [['XB_mtAswJh0', 266, 'hi', 0, 'CHANDRAKAANT SHARMA'], ['2GTBmaBQsMQ', 24, '', 1, 'lee amy']]);
  window.US_VIDEOS = { found: '18 December 2026', jobs: J };
})();
