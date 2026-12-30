// Peoples of the Earth and the names their children get. Where each one lived is a point on the map. `age` says when it
// may appear: 0 is there from the start, higher ones only come when an older people of the same family splits or mixes
// near their homeland. What a people is like is never written here. That still follows from its land.
export interface RealPeople {
  name: string;
  adj: string;
  lat: number;
  lon: number;
  family: string;
  age: number;
  pool: string;
}
/** Name, adjective, latitude, longitude, family, age, names. */
const TABLE = `
Sumerians|Sumerian|31.3|45.6|sumer|0|sumer
Akkadians|Akkadian|33.1|44.1|semitic|0|akkad
Canaanites|Canaanite|33.5|35.5|semitic|0|canaan
Phoenicians|Phoenician|33.6|35.4|semitic|2|canaan
Hebrews|Hebrew|31.8|35.2|semitic|2|hebrew
Arameans|Aramean|34.8|38.0|semitic|2|canaan
Arabs|Arab|24.5|42.0|semitic|0|arab
Sabaeans|Sabaean|15.5|45.0|semitic|1|arab
Ethiopians|Ethiopian|10.5|39.0|semitic|2|ethiop
Egyptians|Egyptian|27.0|31.0|egypt|0|egypt
Nubians|Nubian|19.0|31.5|nile|0|nubia
Berbers|Berber|33.5|3.0|berber|0|berber
Tuareg|Tuareg|21.0|4.0|berber|3|berber
Hattians|Hattian|40.0|34.0|hatti|0|hittite
Hittites|Hittite|39.5|33.5|aryan|1|hittite
Greeks|Greek|38.3|23.0|aryan|1|greek
Macedonians|Macedonian|40.8|22.3|aryan|2|greek
Illyrians|Illyrian|42.5|19.5|aryan|2|latin
Thracians|Thracian|42.5|26.0|aryan|2|greek
Italics|Italic|41.8|13.2|aryan|1|latin
Romans|Roman|41.9|12.5|aryan|2|latin
Etruscans|Etruscan|43.0|11.5|etruria|0|etruscan
Iberians|Iberian|40.0|-1.5|iberia|0|iberia
Basques|Basque|43.1|-1.8|iberia|2|basque
Celts|Celtic|47.8|7.5|aryan|1|celt
Gauls|Gallic|47.0|2.5|aryan|2|celt
Britons|British|52.3|-1.7|aryan|2|celt
Irish|Irish|53.3|-7.8|aryan|2|irish
Welsh|Welsh|52.2|-3.8|aryan|3|welsh
Scots|Scottish|56.8|-4.4|aryan|3|irish
Germans|German|51.0|10.0|aryan|1|german
Goths|Gothic|53.5|19.5|aryan|2|german
Franks|Frankish|50.3|5.0|aryan|3|german
Norse|Norse|60.5|9.0|aryan|2|norse
Danes|Danish|55.8|10.0|aryan|3|norse
Swedes|Swedish|59.3|16.5|aryan|3|norse
English|English|52.0|-0.8|aryan|3|english
Dutch|Dutch|52.2|5.3|aryan|4|dutch
French|French|47.8|2.3|aryan|3|french
Occitans|Occitan|43.8|2.8|aryan|4|french
Spanish|Spanish|40.3|-4.0|aryan|3|spanish
Portuguese|Portuguese|39.8|-8.2|aryan|3|portuguese
Catalans|Catalan|41.6|1.6|aryan|4|spanish
Italians|Italian|43.5|11.8|aryan|3|italian
Romanians|Romanian|45.5|25.0|aryan|4|romanian
Slavs|Slavic|51.0|26.0|aryan|1|slav
Poles|Polish|52.0|19.5|aryan|3|polish
Czechs|Czech|49.8|15.0|aryan|3|czech
Russians|Russian|56.5|38.0|aryan|3|russian
Ukrainians|Ukrainian|49.5|31.0|aryan|3|russian
Serbs|Serbian|44.0|20.8|aryan|3|serb
Croats|Croatian|45.4|16.3|aryan|3|serb
Bulgarians|Bulgarian|42.8|24.8|aryan|3|serb
Balts|Baltic|55.8|24.0|aryan|1|balt
Lithuanians|Lithuanian|55.3|24.0|aryan|3|balt
Finns|Finnish|61.8|25.5|uralic|0|finn
Sami|Sami|68.0|23.5|uralic|1|finn
Estonians|Estonian|58.7|25.6|uralic|3|finn
Magyars|Hungarian|47.2|19.3|uralic|3|magyar
Samoyeds|Samoyedic|66.5|72.0|uralic|0|siberia
Georgians|Georgian|42.0|43.6|caucasus|0|georgia
Armenians|Armenian|40.0|44.5|aryan|1|armenia
Scythians|Scythian|47.5|38.0|aryan|0|persia
Persians|Persian|30.5|53.0|aryan|1|persia
Medes|Median|35.0|48.5|aryan|1|persia
Kurds|Kurdish|36.8|43.0|aryan|3|persia
Pashtuns|Pashtun|32.5|67.5|aryan|2|persia
Sogdians|Sogdian|39.7|66.5|aryan|2|persia
Tajiks|Tajik|38.3|69.5|aryan|4|persia
Elamites|Elamite|32.0|48.8|elam|0|akkad
Harappans|Harappan|28.0|69.5|indus|0|dravida
Indo-Aryans|Vedic|29.5|77.0|aryan|1|india
Hindustanis|Hindustani|27.0|80.0|aryan|3|india
Bengalis|Bengali|23.8|89.5|aryan|3|bengal
Marathas|Maratha|18.8|75.0|aryan|3|india
Gujaratis|Gujarati|22.7|71.5|aryan|3|india
Punjabis|Punjabi|31.2|74.0|aryan|3|punjab
Sinhalese|Sinhalese|7.8|80.7|aryan|2|lanka
Odias|Odia|20.5|84.7|aryan|3|india
Dravidians|Dravidian|14.5|77.5|dravida|0|dravida
Tamils|Tamil|10.8|78.6|dravida|1|dravida
Telugus|Telugu|16.8|79.8|dravida|2|dravida
Kannadigas|Kannada|14.6|75.8|dravida|2|dravida
Malayalis|Malayali|10.3|76.4|dravida|3|dravida
Tibetans|Tibetan|30.0|91.0|tibet|0|tibet
Burmese|Burmese|21.0|95.5|tibet|2|burma
Newars|Newar|27.7|85.3|tibet|2|india
Chinese|Chinese|34.7|112.5|china|0|china
Yue|Yue|23.5|113.0|china|1|china
Wu|Wu|31.0|120.5|china|1|china
Mongols|Mongol|47.5|104.0|steppe|0|mongol
Turks|Turkic|48.5|89.0|steppe|1|turk
Uyghurs|Uyghur|42.5|86.0|steppe|3|turk
Kazakhs|Kazakh|48.5|68.0|steppe|4|turk
Uzbeks|Uzbek|40.5|64.5|steppe|4|turk
Anatolian Turks|Turkish|39.3|32.0|steppe|4|turk
Tatars|Tatar|55.5|50.0|steppe|4|turk
Yakuts|Yakut|62.5|129.0|steppe|3|siberia
Manchus|Manchu|44.5|126.0|tungus|1|manchu
Evenks|Evenk|61.0|102.0|tungus|0|siberia
Koreans|Korean|37.0|127.6|korea|0|korea
Japanese|Japanese|35.3|136.5|japan|1|japan
Ainu|Ainu|43.4|142.5|japan|0|ainu
Vietnamese|Vietnamese|20.8|105.6|viet|1|viet
Khmer|Khmer|12.8|104.5|viet|0|khmer
Mon|Mon|16.8|97.3|viet|1|khmer
Thai|Thai|15.8|100.5|tai|2|thai
Lao|Lao|18.5|102.8|tai|3|thai
Zhuang|Zhuang|23.7|107.5|tai|0|china
Malays|Malay|2.5|102.5|island|1|malay
Javanese|Javanese|-7.4|110.5|island|1|java
Balinese|Balinese|-8.4|115.1|island|3|java
Tagalogs|Tagalog|14.8|121.0|island|1|philip
Austronesians|Austronesian|23.6|121.0|island|0|philip
Malagasy|Malagasy|-19.0|46.8|island|3|malagasy
Fijians|Fijian|-17.8|178.0|island|1|poly
Samoans|Samoan|-13.8|-171.8|island|1|poly
Maori|Maori|-39.0|176.0|island|2|poly
Hawaiians|Hawaiian|20.0|-155.6|island|2|poly
Papuans|Papuan|-5.8|143.5|papua|0|papua
Yolngu|Yolngu|-12.8|135.5|austral|0|austral
Wiradjuri|Wiradjuri|-33.5|147.5|austral|0|austral
Noongar|Noongar|-32.5|117.5|austral|0|austral
Arrernte|Arrernte|-23.7|133.9|austral|1|austral
Mande|Mande|12.8|-7.5|niger|0|mande
Wolof|Wolof|15.0|-15.8|niger|2|mande
Fulani|Fulani|14.5|-12.5|niger|2|mande
Songhai|Songhai|16.3|0.0|nile|1|songhai
Akan|Akan|6.7|-1.6|niger|1|akan
Yoruba|Yoruba|7.6|4.3|niger|1|yoruba
Edo|Edo|6.4|5.7|niger|2|yoruba
Igbo|Igbo|5.8|7.3|niger|1|igbo
Hausa|Hausa|12.3|8.3|chad|0|hausa
Kanuri|Kanuri|12.8|13.3|nile|1|hausa
Bantu|Bantu|5.8|10.8|niger|0|bantu
Kongo|Kongolese|-5.9|14.4|niger|1|bantu
Luba|Luba|-8.0|25.5|niger|2|bantu
Ganda|Ganda|0.5|32.0|niger|2|bantu
Swahili|Swahili|-5.5|39.0|niger|2|swahili
Kikuyu|Kikuyu|-0.7|37.0|niger|3|bantu
Shona|Shona|-19.2|31.0|niger|2|shona
Zulu|Zulu|-28.3|31.2|niger|3|zulu
Sotho|Sotho|-29.0|27.8|niger|3|zulu
San|San|-22.0|21.0|khoisan|0|san
Khoikhoi|Khoikhoi|-32.0|20.5|khoisan|1|san
Oromo|Oromo|7.5|40.0|cush|1|somali
Somalis|Somali|5.5|46.0|cush|1|somali
Kushites|Kushitic|6.5|37.5|cush|0|somali
Maasai|Maasai|-3.0|36.2|nile|2|bantu
Dinka|Dinka|8.0|29.5|nile|1|nubia
Inuit|Inuit|69.0|-95.0|arctic|0|inuit
Kalaallit|Greenlandic|65.5|-50.5|arctic|2|inuit
Aleuts|Aleut|56.0|-160.0|arctic|1|inuit
Dene|Dene|62.5|-118.0|dene|0|dene
Navajo|Navajo|36.2|-109.5|dene|3|dene
Haida|Haida|53.5|-131.0|haida|0|coast
Salish|Salish|48.5|-121.5|haida|1|coast
Cree|Cree|53.0|-88.0|algic|0|algic
Ojibwe|Ojibwe|47.0|-89.5|algic|1|algic
Lenape|Lenape|40.5|-75.0|algic|1|algic
Haudenosaunee|Haudenosaunee|42.8|-76.5|iroquois|0|iroquois
Cherokee|Cherokee|35.4|-83.8|iroquois|1|iroquois
Lakota|Lakota|44.0|-101.5|siouan|0|lakota
Mississippians|Mississippian|38.0|-90.0|siouan|1|lakota
Muscogee|Muscogee|32.8|-85.5|muskogee|0|iroquois
Pueblo|Pueblo|35.8|-106.8|pueblo|0|pueblo
Comanche|Comanche|34.0|-100.0|uto|3|nahua
Shoshone|Shoshone|42.0|-114.0|uto|0|nahua
Chumash|Chumash|35.5|-120.0|coast|0|coast
Nahua|Nahua|19.6|-99.2|uto|1|nahua
Purepecha|Purepecha|19.6|-101.7|purepecha|1|nahua
Zapotecs|Zapotec|17.0|-96.6|oto|0|zapotec
Mixtecs|Mixtec|17.4|-97.8|oto|1|zapotec
Olmecs|Olmec|18.0|-94.4|olmec|0|zapotec
Maya|Maya|17.5|-89.8|maya|0|maya
Taino|Taino|19.0|-71.0|arawak|1|taino
Muisca|Muisca|5.3|-73.6|chibcha|0|muisca
Kalinago|Kalinago|8.0|-65.0|carib|0|taino
Arawaks|Arawak|2.0|-64.0|arawak|0|taino
Quechua|Quechua|-13.4|-72.2|andes|0|quechua
Moche|Moche|-7.9|-78.9|andes|1|quechua
Aymara|Aymara|-16.6|-68.8|andes|1|quechua
Tupi|Tupi|-9.5|-45.5|tupi|0|tupi
Guarani|Guarani|-24.5|-55.0|tupi|1|tupi
Mapuche|Mapuche|-38.5|-72.0|mapuche|0|mapuche
Tehuelche|Tehuelche|-46.0|-69.5|mapuche|1|mapuche
`;
/** Peoples who come from settlers far from home. Any people may become one of these. */
const SETTLED = `
Americans|American|39.0|-80.0|new|5|english
Quebecois|Quebecois|47.0|-72.0|new|5|french
Canadians|Canadian|45.5|-79.5|new|5|english
Mexicans|Mexican|21.0|-101.0|new|5|spanish
Texans|Texan|31.0|-98.0|new|5|english
Californians|Californian|37.0|-120.5|new|5|english
Cubans|Cuban|22.0|-79.5|new|5|spanish
Haitians|Haitian|19.0|-72.4|new|5|french
Jamaicans|Jamaican|18.1|-77.3|new|5|english
Guatemalans|Guatemalan|14.8|-90.5|new|5|spanish
Colombians|Colombian|5.5|-74.5|new|5|spanish
Venezuelans|Venezuelan|9.0|-67.0|new|5|spanish
Peruvians|Peruvian|-11.0|-76.0|new|5|spanish
Bolivians|Bolivian|-17.5|-65.5|new|5|spanish
Brazilians|Brazilian|-18.0|-44.5|new|5|portuguese
Paraguayans|Paraguayan|-25.0|-57.0|new|5|spanish
Argentines|Argentine|-34.5|-61.0|new|5|spanish
Uruguayans|Uruguayan|-33.0|-56.0|new|5|spanish
Chileans|Chilean|-34.0|-71.0|new|5|spanish
Afrikaners|Afrikaner|-29.5|25.0|new|5|dutch
Mauritians|Mauritian|-20.2|57.5|new|5|french
Siberians|Siberian|57.0|85.0|new|4|russian
Australians|Australian|-34.0|149.0|new|5|english
Queenslanders|Queensland|-25.0|150.0|new|5|english
New Zealanders|New Zealand|-42.0|172.5|new|5|english
`;
const read = (table: string): RealPeople[] =>
  table
    .trim()
    .split('\n')
    .map(l => {
      const [name, adj, lat, lon, family, age, pool] = l.split('|');
      return { name, adj, lat: +lat, lon: +lon, family, age: +age, pool };
    });
export const PEOPLES = read(TABLE);
export const SETTLERS = read(SETTLED);
/** First names, men and then women, by the peoples who use them. */
export const FIRST_NAMES: Record<string, [string, string]> = {
  sumer: [
    'Gudea Urnammu Shulgi Enlil Lugal Dudu Ennatum Mesilim',
    'Kubaba Baranamtarra Ninbanda Shiptu Geme Nintur',
  ],
  akkad: [
    'Sargon Naram Rimush Ashur Nabu Hammurabi Shamash Adad Zimri',
    'Enheduanna Tashlultum Sammuramat Zakutu Iltani Belit',
  ],
  canaan: [
    'Hiram Hanno Hamilcar Mago Hannibal Ahiram Bomilcar Adon',
    'Elissa Sophonisba Arishat Jezebel Batnoam Yamma',
  ],
  hebrew: [
    'David Solomon Josiah Jonathan Judah Eleazar Simon Ezra Asa',
    'Miriam Deborah Hannah Salome Judith Abigail Ruth',
  ],
  arab: [
    'Khalid Umar Harun Yusuf Hassan Tariq Salim Mansur Idris Faisal',
    'Zaynab Layla Khawla Shajar Lubna Arwa Safiya Mariam',
  ],
  ethiop: [
    'Ezana Kaleb Lalibela Yekuno Amda Zara Fasil Tewodros Menelik',
    'Makeda Gudit Mentewab Taytu Zewditu Eleni',
  ],
  egypt: [
    'Khufu Djoser Ahmose Thutmose Seti Ramesses Amenhotep Pepi Senusret',
    'Hatshepsut Nefertari Tiye Merneith Sobekneferu Ahhotep Isetnofret',
  ],
  nubia: [
    'Piye Taharqa Shabaka Alara Kashta Arkamani Natakamani',
    'Amanirenas Amanitore Shanakdakhete Amanishakheto Abar',
  ],
  berber: [
    'Massinissa Jugurtha Juba Koceila Yusuf Tashfin Izem Ziri',
    'Dihya Tinhinan Tanit Kahina Zaynab Lalla',
  ],
  hittite: [
    'Hattusili Mursili Suppiluliuma Tudhaliya Muwatalli Telipinu Arnuwanda',
    'Puduhepa Asmunikal Harapsili Kammani Nikalmati',
  ],
  greek: [
    'Alexandros Leonidas Perikles Solon Philippos Demetrios Kimon Lysandros Nikias',
    'Aspasia Olympias Berenike Kleopatra Helene Gorgo Phile',
  ],
  latin: [
    'Marcus Lucius Gaius Quintus Publius Titus Aulus Decimus Servius',
    'Livia Julia Cornelia Octavia Fulvia Claudia Aurelia',
  ],
  etruscan: ['Lars Aule Larth Vel Arruns Thefarie Caile', 'Tanaquil Ramtha Larthia Velia Thania'],
  iberia: ['Indibil Mandonio Orison Culchas Edecon Besadino', 'Himilce Imilce Neitin Tannepaeser'],
  basque: ['Eneko Antso Garcia Xabier Iker Peio', 'Amaia Oneka Toda Maite Ainhoa Nerea'],
  celt: [
    'Vercingetorix Brennus Ambiorix Cassivellaunus Caratacus Dumnorix Bellovesus',
    'Boudica Cartimandua Onomaris Chiomara Brigita',
  ],
  irish: [
    'Brian Niall Cormac Conall Diarmait Aedan Fergus Malcolm Donnchad',
    'Maeve Grainne Aoife Gormlaith Deirdre Sorcha',
  ],
  welsh: ['Llywelyn Owain Rhodri Hywel Gruffudd Rhys Maredudd', 'Gwenllian Nest Angharad Siwan Branwen'],
  german: [
    'Otto Heinrich Friedrich Konrad Alaric Ludwig Clovis Theodoric Karl',
    'Adelheid Mathilde Hildegard Gisela Kunigunde Amalia',
  ],
  norse: [
    'Harald Erik Olaf Sven Knut Sigurd Magnus Leif Ragnar',
    'Astrid Ingrid Freydis Sigrid Gunnhild Ragnhild Margrete',
  ],
  english: [
    'Alfred Edward Henry William John Richard Thomas George Edmund',
    'Elizabeth Anne Mary Victoria Matilda Eleanor Jane',
  ],
  dutch: [
    'Willem Maurits Johan Pieter Cornelis Hendrik Adriaan',
    'Wilhelmina Johanna Beatrix Saskia Kenau Emma',
  ],
  french: [
    'Louis Philippe Charles Henri Jean Robert Hugues Napoléon',
    'Jeanne Catherine Aliénor Blanche Isabelle Marguerite',
  ],
  spanish: [
    'Fernando Alfonso Felipe Carlos Rodrigo Sancho Diego Pedro',
    'Isabel Urraca Juana Teresa Leonor Inés',
  ],
  portuguese: ['Afonso João Manuel Henrique Dinis Vasco Pedro', 'Inês Filipa Leonor Maria Teresa Beatriz'],
  italian: [
    'Lorenzo Cosimo Giovanni Francesco Galeazzo Vittorio Ludovico Enrico',
    'Caterina Lucrezia Bianca Isabella Matilde Giovanna',
  ],
  romanian: ['Mircea Stefan Mihai Radu Basarab Alexandru Iancu', 'Maria Elena Ruxandra Ana Domnica'],
  slav: ['Samo Rurik Mal Boz Dragomir Milos Borislav', 'Libuse Olga Milena Slava Rada'],
  polish: [
    'Kazimierz Mieszko Bolesław Władysław Zygmunt Jan Stanisław',
    'Jadwiga Anna Barbara Emilia Dobrawa',
  ],
  czech: ['Václav Karel Otakar Jan Jiří Zikmund', 'Ludmila Eliška Anežka Libuše Božena'],
  russian: [
    'Ivan Vladimir Yaroslav Dmitri Pyotr Mikhail Alexei Boris',
    'Olga Yekaterina Sofia Anna Yelena Natalia',
  ],
  serb: ['Stefan Dušan Lazar Simeon Tomislav Boris Ivan', 'Milica Jelena Mara Simonida Teodora'],
  balt: ['Mindaugas Gediminas Algirdas Vytautas Jogaila Kęstutis', 'Birutė Morta Ona Aldona Barbora'],
  finn: ['Lalli Väinö Kaarle Matti Eero Lembitu Olli', 'Aino Kaija Helka Maarit Linda Inkeri'],
  magyar: ['Árpád István László Béla Mátyás Géza Kálmán', 'Erzsébet Ilona Sarolt Katalin Mária'],
  siberia: ['Tygyn Bolot Nyurgun Ailek Dugar Sebyan', 'Udagan Aiyyna Tuyara Nyurguyana Kyunney'],
  georgia: ['Bagrat Davit Giorgi Vakhtang Erekle Pharnavaz', 'Tamar Rusudan Ketevan Nino Mariam'],
  armenia: ['Tigran Artashes Ashot Gagik Trdat Levon Vardan', 'Zabel Parandzem Ani Erato Khosrovanush'],
  persia: [
    'Kurush Darayavaush Khosrow Ardashir Shapur Mehrdad Abbas Karim Nader',
    'Atossa Purandokht Azarmidokht Shirin Parisa Amastri',
  ],
  dravida: [
    'Rajaraja Rajendra Karikala Krishna Pulakeshin Harihara Bukka Vikrama',
    'Rudrama Mangammal Velu Kundavai Chennamma Abbakka',
  ],
  india: [
    'Chandragupta Ashoka Samudra Harsha Bhoja Prithviraj Shivaji Pratap Akbar',
    'Lakshmi Ahilya Durgavati Prabhavati Tarabai Raziya',
  ],
  bengal: ['Gopala Dharmapala Lakshman Ganesha Isa Siraj', 'Rani Bhavashankari Rashmoni Chandrabati Khana'],
  punjab: ['Ranjit Hari Jassa Porus Baba Sukha', 'Jind Sada Bhago Sahib Mehtab'],
  lanka: ['Vijaya Parakramabahu Dutugemunu Kassapa Devanampiya', 'Anula Lilavati Sivali Dona Kalyanavati'],
  tibet: ['Songtsen Trisong Langdarma Tashi Dorje Tenzin', 'Pema Yeshe Dolma Lhamo Trimalo'],
  burma: ['Anawrahta Kyansittha Bayinnaung Alaungpaya Mindon', 'Shin Supayalat Pwa Mibaya Thiri'],
  china: ['Wen Zheng Bang Shimin Kuangyin Yuanzhang Jing Che Yan', 'Zhao Cixi Ban Lü Xian Yifu'],
  mongol: ['Temujin Ogedei Kublai Mongke Batu Dayan Altan', 'Sorghaghtani Mandukhai Khutulun Börte Töregene'],
  turk: [
    'Osman Mehmed Suleiman Alp Bumin Timur Selim Tughril Bayezid',
    'Roxelana Kösem Tomyris Nurbanu Turhan Saray',
  ],
  manchu: ['Nurhaci Hong Aguda Dorgon Wanyan Fulin', 'Bumbutai Abahai Yehe Hoifa'],
  korea: ['Gwanggaeto Jangsu Wang Seong Sejong Taejo Munmu', 'Seondeok Jindeok Hwanghu Shin Soheon'],
  japan: [
    'Yoritomo Takauji Nobunaga Ieyasu Hideyoshi Kiyomori Michinaga',
    'Himiko Suiko Masako Jitō Murasaki Nene',
  ],
  ainu: ['Shakushain Koshamain Onibishi Tekemari', 'Imekanu Chiri Rera Nupuri'],
  viet: ['Bo Linh Loi Hue Quang Hoan Thai', 'Trac Nhi Trieu Lan Ngoc Mai'],
  khmer: ['Jayavarman Suryavarman Yasovarman Indravarman Rajendravarman', 'Jayadevi Indradevi Soma Kanitha'],
  thai: ['Ramkhamhaeng Naresuan Taksin Narai Fa Ngum Chulalongkorn', 'Suriyothai Suphankanlaya Mo Chan Thep'],
  malay: ['Parameswara Mansur Mahmud Hang Iskandar Dapunta', 'Tun Safiah Fatimah Che Siti'],
  java: ['Hayam Gajah Airlangga Ken Senopati Agung', 'Tribhuwana Gayatri Shima Kartini Dedes'],
  philip: ['Lakandula Rajah Humabon Soliman Lapu Datu', 'Urduja Gabriela Maria Dayang Tandang'],
  malagasy: ['Andriana Radama Ralambo Andrianampoinimerina', 'Ranavalona Rasoherina Rafohy Rangita'],
  poly: [
    'Kamehameha Tamatoa Umi Hongi Tawhiao Pomare Malietoa',
    'Salamasina Liliuokalani Kaahumanu Hinemoa Moana',
  ],
  papua: ['Kombe Wamp Tiki Ongka Mek', 'Yagl Kuma Nori Wena'],
  austral: ['Yagan Pemulwuy Windradyne Bennelong Wonga', 'Barangaroo Mirrin Kirra Alinta Lowanna'],
  mande: ['Sundiata Musa Sakura Uli Samori Lat Biton', 'Kassi Nana Sogolon Aline Ndate'],
  songhai: ['Sunni Askia Ishaq Dawud Benkan', 'Kassai Dandi Hawa Faria'],
  akan: ['Osei Opoku Kofi Kwame Prempeh Kwaku', 'Yaa Akua Afua Pokou Abena'],
  yoruba: ['Oduduwa Ewuare Oranmiyan Esigie Abiodun Ajaka', 'Idia Moremi Efunroye Orompoto Emotan'],
  igbo: ['Eri Jaja Chukwu Obi Nnamdi Okoro', 'Ahebi Omu Adaeze Ngozi Nneka'],
  hausa: ['Bagauda Rumfa Idris Kanta Dunama Sarki', 'Amina Bakwa Zaria Daurama Aisa'],
  bantu: ['Nzinga Lukeni Kalala Ilunga Kimera Mutesa Afonso', 'Njinga Muhumuza Nakku Nehanda Wangu'],
  swahili: ['Ali Hassan Sulaiman Kilwa Fumo Mkwawa', 'Mwana Fatuma Siti Asha Sabani'],
  shona: ['Mutota Matope Dombo Munhumutapa Chirisa', 'Nehanda Nyamhita Chipo Tendai'],
  zulu: ['Shaka Dingane Cetshwayo Moshoeshoe Sobhuza Mpande', 'Nandi Mkabayi Mantatisi Labotsibeni Thandi'],
  san: ['Kabbo Dawid Tuma Autshumato Hendrik', 'Krotoa Nai Kweiten Tuma'],
  somali: ['Ahmed Abadir Garad Sayyid Abba Gada', 'Arawelo Dudi Hawo Ebla Akko'],
  inuit: ['Qitdlaq Nanook Kiviuq Amaruq Aqpik', 'Sedna Arnaq Panik Uki Taqulik'],
  dene: ['Akaitcho Manuelito Cochise Thanadelthur Mangas', 'Lozen Asdzaa Dahteste Haseya'],
  coast: ['Sealth Koyah Cunnyha Tomol Kitsap', 'Kikisoblu Weetamoo Solita Ilchee'],
  algic: ['Tecumseh Pontiac Tamanend Poundmaker Metacom', 'Weetamoo Nokomis Nanye Oshki'],
  iroquois: [
    'Hiawatha Deganawida Sequoyah Tadodaho Oconostota Dragging',
    'Jigonsaseh Nanyehi Ahyoka Wilma Degonwadonti',
  ],
  lakota: ['Tatanka Mahpiya Tasunke Sinte Gall Cahokia', 'Winyan Wastewin Zintkala Hanwi'],
  pueblo: ['Popé Catiti Tupatu Naranjo', 'Kaya Povi Tsankawi Nampeyo'],
  nahua: [
    'Itzcoatl Moctezuma Ahuitzotl Axayacatl Nezahualcoyotl Tlacaelel Cuauhtemoc',
    'Atotoztli Xochitl Malinalxochitl Papantzin Citlali',
  ],
  zapotec: ['Cosijoeza Cosijopi Zaachila Dzahui Ocho', 'Donaji Xunashi Seis Tres'],
  maya: ['Pakal Kinich Yax Sihyaj Jasaw Kawil Hunac', 'Kabel Sak Yohl Wak Chanil Ixchel'],
  taino: ['Caonabo Guarionex Hatuey Agueybana Tamanaco', 'Anacaona Higuanama Yuiza Loiza'],
  muisca: ['Nemequene Tisquesusa Saguamanchica Tundama', 'Furatena Bachue Zoratama'],
  quechua: ['Pachacuti Huayna Tupac Manco Viracocha Atahualpa Sinchi', 'Mama Chañan Cura Rahua Cusi Micaela'],
  tupi: ['Cunhambebe Arariboia Sepé Tibiriçá Aimberê', 'Bartira Paraguaçu Jaci Potira'],
  mapuche: ['Lautaro Caupolicán Galvarino Pelantaro Orkeke', 'Guacolda Fresia Janequeo Rayen'],
};
