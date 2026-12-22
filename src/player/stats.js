// Oyuncunun ihtiyaçları, yetenekleri, banka hesabı ve meslek durumu.
import { places } from '../world/cityBuild.js';

// ================= AŞAMA E: karakter ve ekonomi =================
// Burak'ın ilk hâli: siyah şeritli eşofman takımı, beyaz tişört, keko tıraşı.
export const startLook = {
  shirt: '#f2f0ea',
  jacket: '#1d1e24',
  track: true,
  pants: '#1d1e24',
  legStripe: true,
  hairc: '#1a1410',
  hs: 'keko',
  skin: '#d8a57e',
};
places.look = { ...startLook };
places.furn=new Set();
export const needs={hun:85,su:90}/* tokluk ve su (susuzluk); 0 = çok aç / çok susamış */;export const skills={drive:0,stam:0,ikna:0,usta:0};
export const bank={acct:0,loan:0,bills:[],props:[],auto:false,week:-1,log:[]};
export const careerState={kurye:false,kjob:null,earn:{kurye:0,garson:0,tamir:0,simit:0}};
