// Oyuncunun ihtiyaçları, yetenekleri, banka hesabı ve meslek durumu.
import { places } from '../world/cityBuild.js';

// ================= AŞAMA E: karakter ve ekonomi =================
places.look={shirt:'#2b3a4a',jacket:'#3a2e24',pants:'#24303e',hairc:'#1a1410',hs:'short',skin:'#d8a57e'};
places.furn=new Set();
export const needs={hun:85,su:90}/* tokluk ve su (susuzluk); 0 = çok aç / çok susamış */;export const skills={drive:0,stam:0,ikna:0,usta:0};
export const bank={acct:0,loan:0,bills:[],props:[],auto:false,week:-1,log:[]};
export const careerState={taxi:false,kurye:false,fare:null,kjob:null,earn:{taxi:0,kurye:0,garson:0,tamir:0,simit:0}};
