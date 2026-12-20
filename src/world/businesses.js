// Şehirdeki işletme türleri (bakkal, berber, kahvehane...) ve listesi.

// ---------------- businesses ----------------
export const businessTypes={bakkal:{lab:'Bakkal',col:'#c0392b',int:'market'},market:{lab:'Market',col:'#d35400',int:'market'},berber:{lab:'Berber',col:'#2c6fbb',int:'berber'},kahve:{lab:'Kahvehane',col:'#7b4a26',int:'kahve'},kafe:{lab:'Kafe',col:'#3d7a5a',int:'kafe'},restoran:{lab:'Lokanta',col:'#a8322d',int:'kafe'},tamir:{lab:'Oto Tamir',col:'#34495e',int:'tamir'},benzin:{lab:'Benzinlik',col:'#e67e22',int:'market'},firin:{lab:'Fırın',col:'#b9770e',int:'firin'},eczane:{lab:'Eczane',col:'#1e8449',int:'eczane'},galeri:{lab:'Oto Galeri',col:'#222',int:'galeri'},parca:{lab:'Yedek Parça',col:'#5d6d7e',int:'dukkan'},dukkan:{lab:'Dükkân',col:'#6c5b4b',int:'dukkan'},saglik:{lab:'Sağlık Merkezi',col:'#c0392b',int:'saglik'},ofis:{lab:'Ofis',col:'#1b2631',int:'ofis'},depo:{lab:'Depo',col:'#4d4d4d',int:'depo'}};
export const businessList=[// id,name,type,district,(story)
 ['sukru',"Şükrü'nün Bakkalı",'bakkal','kuyulu'],['yildiz','Yıldız Bakkal','bakkal','ihlamur'],['kosebasi','Köşebaşı Bakkal','bakkal','bahce'],['derebakkal','Dere Bakkal','bakkal','dere'],
 ['ucuzcu','Ucuzcu Market','market','carsi'],['mahmarket','Mahalle Market','market','ihlamur'],['kentmarket','Kent Market','market','site'],
 ['yasar','Berber Yaşar','berber','carsi'],['makas','Makas Kuaför','berber','ihlamur'],['ustaberber','Usta Berber','berber','dere'],
 ['cinaralti','Çınaraltı Kahvesi','kahve','dere'],['emekli','Emekliler Kahvesi','kahve','kuyulu'],
 ['kose','Köşe Kafe','kafe','carsi'],['dem','Dem Kafe','kafe','site'],
 ['lezzet','Lezzet Lokantası','restoran','carsi'],['durumcu','Dürümcü Hasan','restoran','kuyulu'],['pide','Karadeniz Pide','restoran','ihlamur'],['balikci','Balıkçı Rıfat','restoran','dere'],
 ['kemal','Kemal Usta Oto','tamir','sanayi'],['demir','Demir Oto','tamir','sanayi'],['lastik','Hızlı Lastik','tamir','sanayi'],['parca','Usta Yedek Parça','parca','sanayi'],['galeri','Kent Oto Galeri','galeri','sanayi'],
 ['tasfirin','Taş Fırın','firin','kuyulu'],['sicakfirin','Sıcak Fırın','firin','carsi'],['sifa','Şifa Eczanesi','eczane','carsi'],['dereecz','Dere Eczanesi','eczane','dere'],
 ['saglik','Aile Sağlığı Merkezi','saglik','carsi'],['ferhat','Ferhat İnşaat','ofis','site'],['depo','Yıldırım Lojistik Deposu','depo','sanayi'],
 ['kirtasiye','Kalem Kırtasiye','dukkan','carsi'],['terzi','Terzi Nuri','dukkan','dere'],['manav','Bereket Manav','dukkan','kuyulu'],['tel','Hat İletişim','dukkan','carsi'],['cicek','Papatya Çiçekçi','dukkan','ihlamur'],['kasap','Kasap Necmi','dukkan','kuyulu'],['nalbur','Demirci Nalbur','dukkan','dere'],['tekel','Gece Tekel','dukkan','ihlamur'],['ayakkabi','Adım Ayakkabı','dukkan','carsi'],['kuyumcu','Altın Kuyumcu','dukkan','carsi']];
