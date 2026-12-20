// Oyunun ortak durumu: oyuncu, para, saat, kamera açısı, hikaye durumu, kalabalık listeleri.

// ---------------- player & world state ----------------
export const P={x:0,z:0,h:0,t:0,car:null,m:null,inside:null,ix:0,iz:0};
export let money=200,camYaw=0,camPitch=.28,clockMin=8*60;export const BAG={};
export const S={ch:0,st:0,f:{itibar:0,cengo:0,deniz:0,elif:0,rusvet:false,odedi:false,kanit:false,tanik:false,imzaBelediye:false,kadirOfke:false,depoBiliniyor:false,sona:false},done:{},sig:{},ending:null};
export let AI=[],PEDS=[],PARKED=[];export const NPCS={};

// Başka dosyalardan değiştirilebilmesi için (import edilen değişkene doğrudan atama yapılamaz):
export function setMoney(value) { return (money = value); }
export function setClockMin(value) { return (clockMin = value); }
export function setCamYaw(value) { return (camYaw = value); }
export function setCamPitch(value) { return (camPitch = value); }
