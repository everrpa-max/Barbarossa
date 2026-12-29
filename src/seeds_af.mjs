// North Africa. name|lat|lon|owner (I Italian Libya = Axis, E Egypt = British, X off-map)|flags
// coast = on the coast road (the Via Balbia and its Egyptian continuation); desert = open desert, motorised pieces only
export const SEEDS = `
Tripoli|32.6|13.3|I|coast,port,src
Misurata|32.1|15.1|I|coast
Sirte|31.1|16.7|I|coast
Nofilia|30.7|18.0|I|coast
El Agheila|30.3|19.2|I|coast
Agedabia|30.9|20.25|I|coast
Benghazi|32.0|20.3|I|coast,port
Derna|32.6|22.2|I|coast
Gazala|32.25|23.15|I|coast
Tobruk|32.1|24.0|E|coast,port,fort
Sollum|31.65|25.0|I|coast
Sidi Barrani|31.6|26.0|E|coast
Mersa Matruh|31.35|27.35|E|coast
El Alamein|30.9|28.85|E|coast
Alexandria|31.1|29.95|E|coast,port,obj,src
Cairo|30.65|31.15|E|coast,obj
Suez|30.0|32.55|E|coast,obj
Msus|31.15|21.25|I|desert
Mechili|31.95|21.95|I|desert
Bir Hakeim|31.5|23.4|I|desert
Bir el Gubi|31.35|24.25|I|desert
Maddalena|30.85|25.0|E|desert
Bir Thalata|30.8|26.2|E|desert
Minqar Qaim|30.35|27.45|E|desert
Qattara|29.75|28.5|X|
Tunisia|33.6|9.9|X|
Ghadames|30.6|11.2|X|
Fezzan|29.6|13.8|X|
Hun|29.3|16.2|X|
Marada|29.0|18.6|X|
Jalo|29.3|21.0|X|
Giarabub|29.8|23.6|X|
Siwa|29.4|25.6|X|
Farafra|28.3|28.6|X|
Fayum|28.6|30.6|X|
Sinai|29.3|33.9|X|
Palestine|31.6|34.8|X|
Sicily|37.6|14.2|X|
Calabria|38.6|16.4|X|
Greece|38.0|22.4|X|
Crete|35.2|24.9|X|
Turkey W|37.4|28.8|X|
Turkey E|37.2|32.4|X|
Cyprus|35.0|33.2|X|
`.trim().split('\n').map(l=>{const [name,lat,lon,owner,flags='']=l.split('|');return {name,lat:+lat,lon:+lon,owner,flags:flags.split(',').filter(Boolean)}});
export const ROAD = ['Tripoli','Misurata','Sirte','Nofilia','El Agheila','Agedabia','Benghazi','Derna','Gazala','Tobruk','Sollum','Sidi Barrani','Mersa Matruh','El Alamein','Alexandria','Cairo','Suez'];
export const MALTA = [14.45, 35.9];
