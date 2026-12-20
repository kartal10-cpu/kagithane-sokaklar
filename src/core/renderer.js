// 3B çizim motorunun kurulumu: ekran, sahne, kamera, ışıklar ve gökyüzü.
import { $ } from './utils.js';

// ---------------- renderer ----------------
export const canvas=$('c');export const isTouch='ontouchstart' in window;
export const renderer=new THREE.WebGLRenderer({canvas,antialias:!isTouch,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,isTouch?1.3:1.75));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
export const scene=new THREE.Scene();scene.fog=new THREE.Fog(0xcfd8e0,180,900);
export const camera=new THREE.PerspectiveCamera(58,1,0.25,2500);
export function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}addEventListener('resize',resize);resize();
export const hemi=new THREE.HemisphereLight(0xdfe9f5,0x5a5045,0.75);scene.add(hemi);
export const sun=new THREE.DirectionalLight(0xfff1dc,1.6);sun.castShadow=true;sun.shadow.mapSize.set(isTouch?1024:2048,isTouch?1024:2048);
Object.assign(sun.shadow.camera,{left:-95,right:95,top:95,bottom:-95,near:5,far:600});sun.shadow.bias=-0.0004;sun.shadow.normalBias=0.04;scene.add(sun,sun.target);
// sky dome
export const skyU={top:{value:new THREE.Color()},hor:{value:new THREE.Color()},sunDir:{value:new THREE.Vector3(0,1,0)},sunCol:{value:new THREE.Color(1,.9,.7)}};
export const sky=new THREE.Mesh(new THREE.SphereGeometry(1800,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyU,
 vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform vec3 top;uniform vec3 hor;uniform vec3 sunDir;uniform vec3 sunCol;varying vec3 vP;void main(){float h=clamp(vP.y,0.,1.);vec3 c=mix(hor,top,pow(h,.6));float s=max(dot(normalize(vP),normalize(sunDir)),0.);c+=sunCol*(pow(s,600.)*3.+pow(s,8.)*.25);gl_FragColor=vec4(c,1.);}'}));
scene.add(sky);
