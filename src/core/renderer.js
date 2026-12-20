// 3B çizim motorunun kurulumu: ekran, sahne, kamera, ışıklar ve gökyüzü.
import { byId } from './utils.js';

// ---------------- renderer ----------------
export const canvas=byId('c');export const isTouch='ontouchstart' in window;
export const renderer=new THREE.WebGLRenderer({canvas,antialias:!isTouch,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,isTouch?1.3:1.75));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
export const scene=new THREE.Scene();scene.fog=new THREE.Fog(0xcfd8e0,180,900);
export const camera=new THREE.PerspectiveCamera(58,1,0.25,2500);
export function resizeRenderer(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}addEventListener('resize',resizeRenderer);resizeRenderer();
export const hemiLight=new THREE.HemisphereLight(0xdfe9f5,0x5a5045,0.75);scene.add(hemiLight);
export const sunLight=new THREE.DirectionalLight(0xfff1dc,1.6);sunLight.castShadow=true;sunLight.shadow.mapSize.set(isTouch?1024:2048,isTouch?1024:2048);
Object.assign(sunLight.shadow.camera,{left:-95,right:95,top:95,bottom:-95,near:5,far:600});sunLight.shadow.bias=-0.0004;sunLight.shadow.normalBias=0.04;scene.add(sunLight,sunLight.target);
// sky dome
export const skyUniforms={top:{value:new THREE.Color()},hor:{value:new THREE.Color()},sunDir:{value:new THREE.Vector3(0,1,0)},sunCol:{value:new THREE.Color(1,.9,.7)}};
export const skyDome=new THREE.Mesh(new THREE.SphereGeometry(1800,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyUniforms,
 vertexShader:'varying vec3 vP;void main(){vP=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'uniform vec3 top;uniform vec3 hor;uniform vec3 sunDir;uniform vec3 sunCol;varying vec3 vP;void main(){float h=clamp(vP.y,0.,1.);vec3 c=mix(hor,top,pow(h,.6));float s=max(dot(normalize(vP),normalize(sunDir)),0.);c+=sunCol*(pow(s,600.)*3.+pow(s,8.)*.25);gl_FragColor=vec4(c,1.);}'}));
scene.add(skyDome);
