(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const i of document.querySelectorAll('link[rel="modulepreload"]'))n(i);new MutationObserver(i=>{for(const s of i)if(s.type==="childList")for(const a of s.addedNodes)a.tagName==="LINK"&&a.rel==="modulepreload"&&n(a)}).observe(document,{childList:!0,subtree:!0});function t(i){const s={};return i.integrity&&(s.integrity=i.integrity),i.referrerPolicy&&(s.referrerPolicy=i.referrerPolicy),i.crossOrigin==="use-credentials"?s.credentials="include":i.crossOrigin==="anonymous"?s.credentials="omit":s.credentials="same-origin",s}function n(i){if(i.ep)return;i.ep=!0;const s=t(i);fetch(i.href,s)}})();const ad="modulepreload",od=function(r,e){return new URL(r,e).href},sc={},ld=function(e,t,n){let i=Promise.resolve();if(t&&t.length>0){let u=function(f){return Promise.all(f.map(o=>Promise.resolve(o).then(h=>({status:"fulfilled",value:h}),h=>({status:"rejected",reason:h}))))};const a=document.getElementsByTagName("link"),l=document.querySelector("meta[property=csp-nonce]"),c=l?.nonce||l?.getAttribute("nonce");i=u(t.map(f=>{if(f=od(f,n),f in sc)return;sc[f]=!0;const o=f.endsWith(".css"),h=o?'[rel="stylesheet"]':"";if(n)for(let p=a.length-1;p>=0;p--){const _=a[p];if(_.href===f&&(!o||_.rel==="stylesheet"))return}else if(document.querySelector(`link[href="${f}"]${h}`))return;const d=document.createElement("link");if(d.rel=o?"stylesheet":ad,o||(d.as="script"),d.crossOrigin="",d.href=f,c&&d.setAttribute("nonce",c),document.head.appendChild(d),o)return new Promise((p,_)=>{d.addEventListener("load",p),d.addEventListener("error",()=>_(new Error(`Unable to preload CSS for ${f}`)))})}))}function s(a){const l=new Event("vite:preloadError",{cancelable:!0});if(l.payload=a,window.dispatchEvent(l),!l.defaultPrevented)throw a}return i.then(a=>{for(const l of a||[])l.status==="rejected"&&s(l.reason);return e().catch(s)})};const ul="183",cd=0,rc=1,hd=2,Os=1,ud=2,Ds=3,on=0,Wt=1,yt=2,An=0,ji=1,Gs=2,ac=3,oc=4,dd=5,yi=100,fd=101,pd=102,md=103,gd=104,_d=200,xd=201,vd=202,yd=203,co=204,ho=205,Md=206,Sd=207,bd=208,wd=209,Td=210,Ed=211,Ad=212,Rd=213,Cd=214,uo=0,fo=1,po=2,es=3,mo=4,go=5,_o=6,xo=7,dl=0,Pd=1,Id=2,Rn=0,fl=1,pl=2,ml=3,Qr=4,gl=5,_l=6,xl=7,lc="attached",Ld="detached",lu=300,bi=301,ts=302,la=303,ca=304,Jr=306,ns=1e3,Tn=1001,Xr=1002,At=1003,cu=1004,Ns=1005,_t=1006,Ur=1007,Vn=1008,Yt=1009,hu=1010,uu=1011,Vs=1012,vl=1013,Pn=1014,an=1015,$t=1016,yl=1017,Ml=1018,Hs=1020,du=35902,fu=35899,pu=1021,mu=1022,Jt=1023,Xn=1026,Si=1027,ea=1028,Sl=1029,is=1030,bl=1031,wl=1033,Or=33776,Br=33777,kr=33778,zr=33779,vo=35840,yo=35841,Mo=35842,So=35843,bo=36196,wo=37492,To=37496,Eo=37488,Ao=37489,Ro=37490,Co=37491,Po=37808,Io=37809,Lo=37810,Do=37811,No=37812,Fo=37813,Uo=37814,Oo=37815,Bo=37816,ko=37817,zo=37818,Go=37819,Vo=37820,Ho=37821,Wo=36492,Xo=36494,qo=36495,Yo=36283,$o=36284,Ko=36285,jo=36286,Ws=2300,Xs=2301,ha=2302,cc=2303,hc=2400,uc=2401,dc=2402,Dd=2500,Nd=0,gu=1,Zo=2,Fd=3200,Tl=0,Ud=1,ai="",Et="srgb",Xt="srgb-linear",qr="linear",Je="srgb",Ei=7680,fc=519,Od=512,Bd=513,kd=514,El=515,zd=516,Gd=517,Al=518,Vd=519,Qo=35044,_u=35048,pc="300 es",En=2e3,qs=2001;function Hd(r){for(let e=r.length-1;e>=0;--e)if(r[e]>=65535)return!0;return!1}function Wd(r){return ArrayBuffer.isView(r)&&!(r instanceof DataView)}function Ys(r){return document.createElementNS("http://www.w3.org/1999/xhtml",r)}function Xd(){const r=Ys("canvas");return r.style.display="block",r}const mc={};function Yr(...r){const e="THREE."+r.shift();console.log(e,...r)}function xu(r){const e=r[0];if(typeof e=="string"&&e.startsWith("TSL:")){const t=r[1];t&&t.isStackTrace?r[0]+=" "+t.getLocation():r[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return r}function we(...r){r=xu(r);const e="THREE."+r.shift();{const t=r[0];t&&t.isStackTrace?console.warn(t.getError(e)):console.warn(e,...r)}}function Pe(...r){r=xu(r);const e="THREE."+r.shift();{const t=r[0];t&&t.isStackTrace?console.error(t.getError(e)):console.error(e,...r)}}function $r(...r){const e=r.join(" ");e in mc||(mc[e]=!0,we(...r))}function qd(r,e,t){return new Promise(function(n,i){function s(){switch(r.clientWaitSync(e,r.SYNC_FLUSH_COMMANDS_BIT,0)){case r.WAIT_FAILED:i();break;case r.TIMEOUT_EXPIRED:setTimeout(s,t);break;default:n()}}setTimeout(s,t)})}const Yd={[uo]:fo,[po]:_o,[mo]:xo,[es]:go,[fo]:uo,[_o]:po,[xo]:mo,[go]:es};class us{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});const n=this._listeners;n[e]===void 0&&(n[e]=[]),n[e].indexOf(t)===-1&&n[e].push(t)}hasEventListener(e,t){const n=this._listeners;return n===void 0?!1:n[e]!==void 0&&n[e].indexOf(t)!==-1}removeEventListener(e,t){const n=this._listeners;if(n===void 0)return;const i=n[e];if(i!==void 0){const s=i.indexOf(t);s!==-1&&i.splice(s,1)}}dispatchEvent(e){const t=this._listeners;if(t===void 0)return;const n=t[e.type];if(n!==void 0){e.target=this;const i=n.slice(0);for(let s=0,a=i.length;s<a;s++)i[s].call(this,e);e.target=null}}}const kt=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];let gc=1234567;const Bs=Math.PI/180,ss=180/Math.PI;function mn(){const r=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(kt[r&255]+kt[r>>8&255]+kt[r>>16&255]+kt[r>>24&255]+"-"+kt[e&255]+kt[e>>8&255]+"-"+kt[e>>16&15|64]+kt[e>>24&255]+"-"+kt[t&63|128]+kt[t>>8&255]+"-"+kt[t>>16&255]+kt[t>>24&255]+kt[n&255]+kt[n>>8&255]+kt[n>>16&255]+kt[n>>24&255]).toLowerCase()}function Ve(r,e,t){return Math.max(e,Math.min(t,r))}function Rl(r,e){return(r%e+e)%e}function $d(r,e,t,n,i){return n+(r-e)*(i-n)/(t-e)}function Kd(r,e,t){return r!==e?(t-r)/(e-r):0}function ks(r,e,t){return(1-t)*r+t*e}function jd(r,e,t,n){return ks(r,e,1-Math.exp(-t*n))}function Zd(r,e=1){return e-Math.abs(Rl(r,e*2)-e)}function Qd(r,e,t){return r<=e?0:r>=t?1:(r=(r-e)/(t-e),r*r*(3-2*r))}function Jd(r,e,t){return r<=e?0:r>=t?1:(r=(r-e)/(t-e),r*r*r*(r*(r*6-15)+10))}function ef(r,e){return r+Math.floor(Math.random()*(e-r+1))}function tf(r,e){return r+Math.random()*(e-r)}function nf(r){return r*(.5-Math.random())}function sf(r){r!==void 0&&(gc=r);let e=gc+=1831565813;return e=Math.imul(e^e>>>15,e|1),e^=e+Math.imul(e^e>>>7,e|61),((e^e>>>14)>>>0)/4294967296}function rf(r){return r*Bs}function af(r){return r*ss}function of(r){return(r&r-1)===0&&r!==0}function lf(r){return Math.pow(2,Math.ceil(Math.log(r)/Math.LN2))}function cf(r){return Math.pow(2,Math.floor(Math.log(r)/Math.LN2))}function hf(r,e,t,n,i){const s=Math.cos,a=Math.sin,l=s(t/2),c=a(t/2),u=s((e+n)/2),f=a((e+n)/2),o=s((e-n)/2),h=a((e-n)/2),d=s((n-e)/2),p=a((n-e)/2);switch(i){case"XYX":r.set(l*f,c*o,c*h,l*u);break;case"YZY":r.set(c*h,l*f,c*o,l*u);break;case"ZXZ":r.set(c*o,c*h,l*f,l*u);break;case"XZX":r.set(l*f,c*p,c*d,l*u);break;case"YXY":r.set(c*d,l*f,c*p,l*u);break;case"ZYZ":r.set(c*p,c*d,l*f,l*u);break;default:we("MathUtils: .setQuaternionFromProperEuler() encountered an unknown order: "+i)}}function fn(r,e){switch(e.constructor){case Float32Array:return r;case Uint32Array:return r/4294967295;case Uint16Array:return r/65535;case Uint8Array:return r/255;case Int32Array:return Math.max(r/2147483647,-1);case Int16Array:return Math.max(r/32767,-1);case Int8Array:return Math.max(r/127,-1);default:throw new Error("Invalid component type.")}}function nt(r,e){switch(e.constructor){case Float32Array:return r;case Uint32Array:return Math.round(r*4294967295);case Uint16Array:return Math.round(r*65535);case Uint8Array:return Math.round(r*255);case Int32Array:return Math.round(r*2147483647);case Int16Array:return Math.round(r*32767);case Int8Array:return Math.round(r*127);default:throw new Error("Invalid component type.")}}const ut={DEG2RAD:Bs,RAD2DEG:ss,generateUUID:mn,clamp:Ve,euclideanModulo:Rl,mapLinear:$d,inverseLerp:Kd,lerp:ks,damp:jd,pingpong:Zd,smoothstep:Qd,smootherstep:Jd,randInt:ef,randFloat:tf,randFloatSpread:nf,seededRandom:sf,degToRad:rf,radToDeg:af,isPowerOfTwo:of,ceilPowerOfTwo:lf,floorPowerOfTwo:cf,setQuaternionFromProperEuler:hf,normalize:nt,denormalize:fn};class Ee{constructor(e=0,t=0){Ee.prototype.isVector2=!0,this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){const t=this.x,n=this.y,i=e.elements;return this.x=i[0]*t+i[3]*n+i[6],this.y=i[1]*t+i[4]*n+i[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=Ve(this.x,e.x,t.x),this.y=Ve(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=Ve(this.x,e,t),this.y=Ve(this.y,e,t),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(Ve(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){const t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;const n=this.dot(e)/t;return Math.acos(Ve(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){const t=this.x-e.x,n=this.y-e.y;return t*t+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){const n=Math.cos(t),i=Math.sin(t),s=this.x-e.x,a=this.y-e.y;return this.x=s*n-a*i+e.x,this.y=s*i+a*n+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}}class pt{constructor(e=0,t=0,n=0,i=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=n,this._w=i}static slerpFlat(e,t,n,i,s,a,l){let c=n[i+0],u=n[i+1],f=n[i+2],o=n[i+3],h=s[a+0],d=s[a+1],p=s[a+2],_=s[a+3];if(o!==_||c!==h||u!==d||f!==p){let g=c*h+u*d+f*p+o*_;g<0&&(h=-h,d=-d,p=-p,_=-_,g=-g);let m=1-l;if(g<.9995){const x=Math.acos(g),M=Math.sin(x);m=Math.sin(m*x)/M,l=Math.sin(l*x)/M,c=c*m+h*l,u=u*m+d*l,f=f*m+p*l,o=o*m+_*l}else{c=c*m+h*l,u=u*m+d*l,f=f*m+p*l,o=o*m+_*l;const x=1/Math.sqrt(c*c+u*u+f*f+o*o);c*=x,u*=x,f*=x,o*=x}}e[t]=c,e[t+1]=u,e[t+2]=f,e[t+3]=o}static multiplyQuaternionsFlat(e,t,n,i,s,a){const l=n[i],c=n[i+1],u=n[i+2],f=n[i+3],o=s[a],h=s[a+1],d=s[a+2],p=s[a+3];return e[t]=l*p+f*o+c*d-u*h,e[t+1]=c*p+f*h+u*o-l*d,e[t+2]=u*p+f*d+l*h-c*o,e[t+3]=f*p-l*o-c*h-u*d,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,n,i){return this._x=e,this._y=t,this._z=n,this._w=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){const n=e._x,i=e._y,s=e._z,a=e._order,l=Math.cos,c=Math.sin,u=l(n/2),f=l(i/2),o=l(s/2),h=c(n/2),d=c(i/2),p=c(s/2);switch(a){case"XYZ":this._x=h*f*o+u*d*p,this._y=u*d*o-h*f*p,this._z=u*f*p+h*d*o,this._w=u*f*o-h*d*p;break;case"YXZ":this._x=h*f*o+u*d*p,this._y=u*d*o-h*f*p,this._z=u*f*p-h*d*o,this._w=u*f*o+h*d*p;break;case"ZXY":this._x=h*f*o-u*d*p,this._y=u*d*o+h*f*p,this._z=u*f*p+h*d*o,this._w=u*f*o-h*d*p;break;case"ZYX":this._x=h*f*o-u*d*p,this._y=u*d*o+h*f*p,this._z=u*f*p-h*d*o,this._w=u*f*o+h*d*p;break;case"YZX":this._x=h*f*o+u*d*p,this._y=u*d*o+h*f*p,this._z=u*f*p-h*d*o,this._w=u*f*o-h*d*p;break;case"XZY":this._x=h*f*o-u*d*p,this._y=u*d*o-h*f*p,this._z=u*f*p+h*d*o,this._w=u*f*o+h*d*p;break;default:we("Quaternion: .setFromEuler() encountered an unknown order: "+a)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){const n=t/2,i=Math.sin(n);return this._x=e.x*i,this._y=e.y*i,this._z=e.z*i,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(e){const t=e.elements,n=t[0],i=t[4],s=t[8],a=t[1],l=t[5],c=t[9],u=t[2],f=t[6],o=t[10],h=n+l+o;if(h>0){const d=.5/Math.sqrt(h+1);this._w=.25/d,this._x=(f-c)*d,this._y=(s-u)*d,this._z=(a-i)*d}else if(n>l&&n>o){const d=2*Math.sqrt(1+n-l-o);this._w=(f-c)/d,this._x=.25*d,this._y=(i+a)/d,this._z=(s+u)/d}else if(l>o){const d=2*Math.sqrt(1+l-n-o);this._w=(s-u)/d,this._x=(i+a)/d,this._y=.25*d,this._z=(c+f)/d}else{const d=2*Math.sqrt(1+o-n-l);this._w=(a-i)/d,this._x=(s+u)/d,this._y=(c+f)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let n=e.dot(t)+1;return n<1e-8?(n=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=n):(this._x=0,this._y=-e.z,this._z=e.y,this._w=n)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=n),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(Ve(this.dot(e),-1,1)))}rotateTowards(e,t){const n=this.angleTo(e);if(n===0)return this;const i=Math.min(1,t/n);return this.slerp(e,i),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){const n=e._x,i=e._y,s=e._z,a=e._w,l=t._x,c=t._y,u=t._z,f=t._w;return this._x=n*f+a*l+i*u-s*c,this._y=i*f+a*c+s*l-n*u,this._z=s*f+a*u+n*c-i*l,this._w=a*f-n*l-i*c-s*u,this._onChangeCallback(),this}slerp(e,t){let n=e._x,i=e._y,s=e._z,a=e._w,l=this.dot(e);l<0&&(n=-n,i=-i,s=-s,a=-a,l=-l);let c=1-t;if(l<.9995){const u=Math.acos(l),f=Math.sin(u);c=Math.sin(c*u)/f,t=Math.sin(t*u)/f,this._x=this._x*c+n*t,this._y=this._y*c+i*t,this._z=this._z*c+s*t,this._w=this._w*c+a*t,this._onChangeCallback()}else this._x=this._x*c+n*t,this._y=this._y*c+i*t,this._z=this._z*c+s*t,this._w=this._w*c+a*t,this.normalize();return this}slerpQuaternions(e,t,n){return this.copy(e).slerp(t,n)}random(){const e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),n=Math.random(),i=Math.sqrt(1-n),s=Math.sqrt(n);return this.set(i*Math.sin(e),i*Math.cos(e),s*Math.sin(t),s*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}}class R{constructor(e=0,t=0,n=0){R.prototype.isVector3=!0,this.x=e,this.y=t,this.z=n}set(e,t,n){return n===void 0&&(n=this.z),this.x=e,this.y=t,this.z=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(_c.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(_c.setFromAxisAngle(e,t))}applyMatrix3(e){const t=this.x,n=this.y,i=this.z,s=e.elements;return this.x=s[0]*t+s[3]*n+s[6]*i,this.y=s[1]*t+s[4]*n+s[7]*i,this.z=s[2]*t+s[5]*n+s[8]*i,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){const t=this.x,n=this.y,i=this.z,s=e.elements,a=1/(s[3]*t+s[7]*n+s[11]*i+s[15]);return this.x=(s[0]*t+s[4]*n+s[8]*i+s[12])*a,this.y=(s[1]*t+s[5]*n+s[9]*i+s[13])*a,this.z=(s[2]*t+s[6]*n+s[10]*i+s[14])*a,this}applyQuaternion(e){const t=this.x,n=this.y,i=this.z,s=e.x,a=e.y,l=e.z,c=e.w,u=2*(a*i-l*n),f=2*(l*t-s*i),o=2*(s*n-a*t);return this.x=t+c*u+a*o-l*f,this.y=n+c*f+l*u-s*o,this.z=i+c*o+s*f-a*u,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){const t=this.x,n=this.y,i=this.z,s=e.elements;return this.x=s[0]*t+s[4]*n+s[8]*i,this.y=s[1]*t+s[5]*n+s[9]*i,this.z=s[2]*t+s[6]*n+s[10]*i,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=Ve(this.x,e.x,t.x),this.y=Ve(this.y,e.y,t.y),this.z=Ve(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=Ve(this.x,e,t),this.y=Ve(this.y,e,t),this.z=Ve(this.z,e,t),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(Ve(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){const n=e.x,i=e.y,s=e.z,a=t.x,l=t.y,c=t.z;return this.x=i*c-s*l,this.y=s*a-n*c,this.z=n*l-i*a,this}projectOnVector(e){const t=e.lengthSq();if(t===0)return this.set(0,0,0);const n=e.dot(this)/t;return this.copy(e).multiplyScalar(n)}projectOnPlane(e){return ua.copy(this).projectOnVector(e),this.sub(ua)}reflect(e){return this.sub(ua.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){const t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;const n=this.dot(e)/t;return Math.acos(Ve(n,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){const t=this.x-e.x,n=this.y-e.y,i=this.z-e.z;return t*t+n*n+i*i}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,n){const i=Math.sin(t)*e;return this.x=i*Math.sin(n),this.y=Math.cos(t)*e,this.z=i*Math.cos(n),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,n){return this.x=e*Math.sin(t),this.y=n,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){const t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){const t=this.setFromMatrixColumn(e,0).length(),n=this.setFromMatrixColumn(e,1).length(),i=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=n,this.z=i,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){const e=Math.random()*Math.PI*2,t=Math.random()*2-1,n=Math.sqrt(1-t*t);return this.x=n*Math.cos(e),this.y=t,this.z=n*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}}const ua=new R,_c=new pt;class Oe{constructor(e,t,n,i,s,a,l,c,u){Oe.prototype.isMatrix3=!0,this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,n,i,s,a,l,c,u)}set(e,t,n,i,s,a,l,c,u){const f=this.elements;return f[0]=e,f[1]=i,f[2]=l,f[3]=t,f[4]=s,f[5]=c,f[6]=n,f[7]=a,f[8]=u,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){const t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],this}extractBasis(e,t,n){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(e){const t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){const n=e.elements,i=t.elements,s=this.elements,a=n[0],l=n[3],c=n[6],u=n[1],f=n[4],o=n[7],h=n[2],d=n[5],p=n[8],_=i[0],g=i[3],m=i[6],x=i[1],M=i[4],S=i[7],E=i[2],T=i[5],P=i[8];return s[0]=a*_+l*x+c*E,s[3]=a*g+l*M+c*T,s[6]=a*m+l*S+c*P,s[1]=u*_+f*x+o*E,s[4]=u*g+f*M+o*T,s[7]=u*m+f*S+o*P,s[2]=h*_+d*x+p*E,s[5]=h*g+d*M+p*T,s[8]=h*m+d*S+p*P,this}multiplyScalar(e){const t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){const e=this.elements,t=e[0],n=e[1],i=e[2],s=e[3],a=e[4],l=e[5],c=e[6],u=e[7],f=e[8];return t*a*f-t*l*u-n*s*f+n*l*c+i*s*u-i*a*c}invert(){const e=this.elements,t=e[0],n=e[1],i=e[2],s=e[3],a=e[4],l=e[5],c=e[6],u=e[7],f=e[8],o=f*a-l*u,h=l*c-f*s,d=u*s-a*c,p=t*o+n*h+i*d;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);const _=1/p;return e[0]=o*_,e[1]=(i*u-f*n)*_,e[2]=(l*n-i*a)*_,e[3]=h*_,e[4]=(f*t-i*c)*_,e[5]=(i*s-l*t)*_,e[6]=d*_,e[7]=(n*c-u*t)*_,e[8]=(a*t-n*s)*_,this}transpose(){let e;const t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){const t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,n,i,s,a,l){const c=Math.cos(s),u=Math.sin(s);return this.set(n*c,n*u,-n*(c*a+u*l)+a+e,-i*u,i*c,-i*(-u*a+c*l)+l+t,0,0,1),this}scale(e,t){return this.premultiply(da.makeScale(e,t)),this}rotate(e){return this.premultiply(da.makeRotation(-e)),this}translate(e,t){return this.premultiply(da.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,n,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){const t=this.elements,n=e.elements;for(let i=0;i<9;i++)if(t[i]!==n[i])return!1;return!0}fromArray(e,t=0){for(let n=0;n<9;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){const n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e}clone(){return new this.constructor().fromArray(this.elements)}}const da=new Oe,xc=new Oe().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),vc=new Oe().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function uf(){const r={enabled:!0,workingColorSpace:Xt,spaces:{},convert:function(i,s,a){return this.enabled===!1||s===a||!s||!a||(this.spaces[s].transfer===Je&&(i.r=Wn(i.r),i.g=Wn(i.g),i.b=Wn(i.b)),this.spaces[s].primaries!==this.spaces[a].primaries&&(i.applyMatrix3(this.spaces[s].toXYZ),i.applyMatrix3(this.spaces[a].fromXYZ)),this.spaces[a].transfer===Je&&(i.r=Zi(i.r),i.g=Zi(i.g),i.b=Zi(i.b))),i},workingToColorSpace:function(i,s){return this.convert(i,this.workingColorSpace,s)},colorSpaceToWorking:function(i,s){return this.convert(i,s,this.workingColorSpace)},getPrimaries:function(i){return this.spaces[i].primaries},getTransfer:function(i){return i===ai?qr:this.spaces[i].transfer},getToneMappingMode:function(i){return this.spaces[i].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(i,s=this.workingColorSpace){return i.fromArray(this.spaces[s].luminanceCoefficients)},define:function(i){Object.assign(this.spaces,i)},_getMatrix:function(i,s,a){return i.copy(this.spaces[s].toXYZ).multiply(this.spaces[a].fromXYZ)},_getDrawingBufferColorSpace:function(i){return this.spaces[i].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(i=this.workingColorSpace){return this.spaces[i].workingColorSpaceConfig.unpackColorSpace},fromWorkingColorSpace:function(i,s){return $r("ColorManagement: .fromWorkingColorSpace() has been renamed to .workingToColorSpace()."),r.workingToColorSpace(i,s)},toWorkingColorSpace:function(i,s){return $r("ColorManagement: .toWorkingColorSpace() has been renamed to .colorSpaceToWorking()."),r.colorSpaceToWorking(i,s)}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],n=[.3127,.329];return r.define({[Xt]:{primaries:e,whitePoint:n,transfer:qr,toXYZ:xc,fromXYZ:vc,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:Et},outputColorSpaceConfig:{drawingBufferColorSpace:Et}},[Et]:{primaries:e,whitePoint:n,transfer:Je,toXYZ:xc,fromXYZ:vc,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:Et}}}),r}const We=uf();function Wn(r){return r<.04045?r*.0773993808:Math.pow(r*.9478672986+.0521327014,2.4)}function Zi(r){return r<.0031308?r*12.92:1.055*Math.pow(r,.41666)-.055}let Ai;class df{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let n;if(e instanceof HTMLCanvasElement)n=e;else{Ai===void 0&&(Ai=Ys("canvas")),Ai.width=e.width,Ai.height=e.height;const i=Ai.getContext("2d");e instanceof ImageData?i.putImageData(e,0,0):i.drawImage(e,0,0,e.width,e.height),n=Ai}return n.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){const t=Ys("canvas");t.width=e.width,t.height=e.height;const n=t.getContext("2d");n.drawImage(e,0,0,e.width,e.height);const i=n.getImageData(0,0,e.width,e.height),s=i.data;for(let a=0;a<s.length;a++)s[a]=Wn(s[a]/255)*255;return n.putImageData(i,0,0),t}else if(e.data){const t=e.data.slice(0);for(let n=0;n<t.length;n++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[n]=Math.floor(Wn(t[n]/255)*255):t[n]=Wn(t[n]);return{data:t,width:e.width,height:e.height}}else return we("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}}let ff=0;class Cl{constructor(e=null){this.isSource=!0,Object.defineProperty(this,"id",{value:ff++}),this.uuid=mn(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){const t=this.data;return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<"u"&&t instanceof VideoFrame?e.set(t.displayHeight,t.displayWidth,0):t!==null?e.set(t.width,t.height,t.depth||0):e.set(0,0,0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){const t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];const n={uuid:this.uuid,url:""},i=this.data;if(i!==null){let s;if(Array.isArray(i)){s=[];for(let a=0,l=i.length;a<l;a++)i[a].isDataTexture?s.push(fa(i[a].image)):s.push(fa(i[a]))}else s=fa(i);n.url=s}return t||(e.images[this.uuid]=n),n}}function fa(r){return typeof HTMLImageElement<"u"&&r instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&r instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&r instanceof ImageBitmap?df.getDataURL(r):r.data?{data:Array.from(r.data),width:r.width,height:r.height,type:r.data.constructor.name}:(we("Texture: Unable to serialize Texture."),{})}let pf=0;const pa=new R;class Ct extends us{constructor(e=Ct.DEFAULT_IMAGE,t=Ct.DEFAULT_MAPPING,n=Tn,i=Tn,s=_t,a=Vn,l=Jt,c=Yt,u=Ct.DEFAULT_ANISOTROPY,f=ai){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:pf++}),this.uuid=mn(),this.name="",this.source=new Cl(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=n,this.wrapT=i,this.magFilter=s,this.minFilter=a,this.anisotropy=u,this.format=l,this.internalFormat=null,this.type=c,this.offset=new Ee(0,0),this.repeat=new Ee(1,1),this.center=new Ee(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Oe,this.generateMipmaps=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=f,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0}get width(){return this.source.getSize(pa).x}get height(){return this.source.getSize(pa).y}get depth(){return this.source.getSize(pa).z}get image(){return this.source.data}set image(e=null){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(const t in e){const n=e[t];if(n===void 0){we(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}const i=this[t];if(i===void 0){we(`Texture.setValues(): property '${t}' does not exist.`);continue}i&&n&&i.isVector2&&n.isVector2||i&&n&&i.isVector3&&n.isVector3||i&&n&&i.isMatrix3&&n.isMatrix3?i.copy(n):this[t]=n}}toJSON(e){const t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];const n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),t||(e.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==lu)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case ns:e.x=e.x-Math.floor(e.x);break;case Tn:e.x=e.x<0?0:1;break;case Xr:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case ns:e.y=e.y-Math.floor(e.y);break;case Tn:e.y=e.y<0?0:1;break;case Xr:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}}Ct.DEFAULT_IMAGE=null;Ct.DEFAULT_MAPPING=lu;Ct.DEFAULT_ANISOTROPY=1;class gt{constructor(e=0,t=0,n=0,i=1){gt.prototype.isVector4=!0,this.x=e,this.y=t,this.z=n,this.w=i}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,n,i){return this.x=e,this.y=t,this.z=n,this.w=i,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){const t=this.x,n=this.y,i=this.z,s=this.w,a=e.elements;return this.x=a[0]*t+a[4]*n+a[8]*i+a[12]*s,this.y=a[1]*t+a[5]*n+a[9]*i+a[13]*s,this.z=a[2]*t+a[6]*n+a[10]*i+a[14]*s,this.w=a[3]*t+a[7]*n+a[11]*i+a[15]*s,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);const t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,n,i,s;const c=e.elements,u=c[0],f=c[4],o=c[8],h=c[1],d=c[5],p=c[9],_=c[2],g=c[6],m=c[10];if(Math.abs(f-h)<.01&&Math.abs(o-_)<.01&&Math.abs(p-g)<.01){if(Math.abs(f+h)<.1&&Math.abs(o+_)<.1&&Math.abs(p+g)<.1&&Math.abs(u+d+m-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;const M=(u+1)/2,S=(d+1)/2,E=(m+1)/2,T=(f+h)/4,P=(o+_)/4,v=(p+g)/4;return M>S&&M>E?M<.01?(n=0,i=.707106781,s=.707106781):(n=Math.sqrt(M),i=T/n,s=P/n):S>E?S<.01?(n=.707106781,i=0,s=.707106781):(i=Math.sqrt(S),n=T/i,s=v/i):E<.01?(n=.707106781,i=.707106781,s=0):(s=Math.sqrt(E),n=P/s,i=v/s),this.set(n,i,s,t),this}let x=Math.sqrt((g-p)*(g-p)+(o-_)*(o-_)+(h-f)*(h-f));return Math.abs(x)<.001&&(x=1),this.x=(g-p)/x,this.y=(o-_)/x,this.z=(h-f)/x,this.w=Math.acos((u+d+m-1)/2),this}setFromMatrixPosition(e){const t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=Ve(this.x,e.x,t.x),this.y=Ve(this.y,e.y,t.y),this.z=Ve(this.z,e.z,t.z),this.w=Ve(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=Ve(this.x,e,t),this.y=Ve(this.y,e,t),this.z=Ve(this.z,e,t),this.w=Ve(this.w,e,t),this}clampLength(e,t){const n=this.length();return this.divideScalar(n||1).multiplyScalar(Ve(n,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,n){return this.x=e.x+(t.x-e.x)*n,this.y=e.y+(t.y-e.y)*n,this.z=e.z+(t.z-e.z)*n,this.w=e.w+(t.w-e.w)*n,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}}class mf extends us{constructor(e=1,t=1,n={}){super(),n=Object.assign({generateMipmaps:!1,internalFormat:null,minFilter:_t,depthBuffer:!0,stencilBuffer:!1,resolveDepthBuffer:!0,resolveStencilBuffer:!0,depthTexture:null,samples:0,count:1,depth:1,multiview:!1},n),this.isRenderTarget=!0,this.width=e,this.height=t,this.depth=n.depth,this.scissor=new gt(0,0,e,t),this.scissorTest=!1,this.viewport=new gt(0,0,e,t),this.textures=[];const i={width:e,height:t,depth:n.depth},s=new Ct(i),a=n.count;for(let l=0;l<a;l++)this.textures[l]=s.clone(),this.textures[l].isRenderTargetTexture=!0,this.textures[l].renderTarget=this;this._setTextureOptions(n),this.depthBuffer=n.depthBuffer,this.stencilBuffer=n.stencilBuffer,this.resolveDepthBuffer=n.resolveDepthBuffer,this.resolveStencilBuffer=n.resolveStencilBuffer,this._depthTexture=null,this.depthTexture=n.depthTexture,this.samples=n.samples,this.multiview=n.multiview}_setTextureOptions(e={}){const t={minFilter:_t,generateMipmaps:!1,flipY:!1,internalFormat:null};e.mapping!==void 0&&(t.mapping=e.mapping),e.wrapS!==void 0&&(t.wrapS=e.wrapS),e.wrapT!==void 0&&(t.wrapT=e.wrapT),e.wrapR!==void 0&&(t.wrapR=e.wrapR),e.magFilter!==void 0&&(t.magFilter=e.magFilter),e.minFilter!==void 0&&(t.minFilter=e.minFilter),e.format!==void 0&&(t.format=e.format),e.type!==void 0&&(t.type=e.type),e.anisotropy!==void 0&&(t.anisotropy=e.anisotropy),e.colorSpace!==void 0&&(t.colorSpace=e.colorSpace),e.flipY!==void 0&&(t.flipY=e.flipY),e.generateMipmaps!==void 0&&(t.generateMipmaps=e.generateMipmaps),e.internalFormat!==void 0&&(t.internalFormat=e.internalFormat);for(let n=0;n<this.textures.length;n++)this.textures[n].setValues(t)}get texture(){return this.textures[0]}set texture(e){this.textures[0]=e}set depthTexture(e){this._depthTexture!==null&&(this._depthTexture.renderTarget=null),e!==null&&(e.renderTarget=this),this._depthTexture=e}get depthTexture(){return this._depthTexture}setSize(e,t,n=1){if(this.width!==e||this.height!==t||this.depth!==n){this.width=e,this.height=t,this.depth=n;for(let i=0,s=this.textures.length;i<s;i++)this.textures[i].image.width=e,this.textures[i].image.height=t,this.textures[i].image.depth=n,this.textures[i].isData3DTexture!==!0&&(this.textures[i].isArrayTexture=this.textures[i].image.depth>1);this.dispose()}this.viewport.set(0,0,e,t),this.scissor.set(0,0,e,t)}clone(){return new this.constructor().copy(this)}copy(e){this.width=e.width,this.height=e.height,this.depth=e.depth,this.scissor.copy(e.scissor),this.scissorTest=e.scissorTest,this.viewport.copy(e.viewport),this.textures.length=0;for(let t=0,n=e.textures.length;t<n;t++){this.textures[t]=e.textures[t].clone(),this.textures[t].isRenderTargetTexture=!0,this.textures[t].renderTarget=this;const i=Object.assign({},e.textures[t].image);this.textures[t].source=new Cl(i)}return this.depthBuffer=e.depthBuffer,this.stencilBuffer=e.stencilBuffer,this.resolveDepthBuffer=e.resolveDepthBuffer,this.resolveStencilBuffer=e.resolveStencilBuffer,e.depthTexture!==null&&(this.depthTexture=e.depthTexture.clone()),this.samples=e.samples,this}dispose(){this.dispatchEvent({type:"dispose"})}}class Kt extends mf{constructor(e=1,t=1,n={}){super(e,t,n),this.isWebGLRenderTarget=!0}}class vu extends Ct{constructor(e=null,t=1,n=1,i=1){super(null),this.isDataArrayTexture=!0,this.image={data:e,width:t,height:n,depth:i},this.magFilter=At,this.minFilter=At,this.wrapR=Tn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1,this.layerUpdates=new Set}addLayerUpdate(e){this.layerUpdates.add(e)}clearLayerUpdates(){this.layerUpdates.clear()}}class gf extends Ct{constructor(e=null,t=1,n=1,i=1){super(null),this.isData3DTexture=!0,this.image={data:e,width:t,height:n,depth:i},this.magFilter=At,this.minFilter=At,this.wrapR=Tn,this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}class De{constructor(e,t,n,i,s,a,l,c,u,f,o,h,d,p,_,g){De.prototype.isMatrix4=!0,this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,n,i,s,a,l,c,u,f,o,h,d,p,_,g)}set(e,t,n,i,s,a,l,c,u,f,o,h,d,p,_,g){const m=this.elements;return m[0]=e,m[4]=t,m[8]=n,m[12]=i,m[1]=s,m[5]=a,m[9]=l,m[13]=c,m[2]=u,m[6]=f,m[10]=o,m[14]=h,m[3]=d,m[7]=p,m[11]=_,m[15]=g,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new De().fromArray(this.elements)}copy(e){const t=this.elements,n=e.elements;return t[0]=n[0],t[1]=n[1],t[2]=n[2],t[3]=n[3],t[4]=n[4],t[5]=n[5],t[6]=n[6],t[7]=n[7],t[8]=n[8],t[9]=n[9],t[10]=n[10],t[11]=n[11],t[12]=n[12],t[13]=n[13],t[14]=n[14],t[15]=n[15],this}copyPosition(e){const t=this.elements,n=e.elements;return t[12]=n[12],t[13]=n[13],t[14]=n[14],this}setFromMatrix3(e){const t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,n){return this.determinant()===0?(e.set(1,0,0),t.set(0,1,0),n.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(e,t,n){return this.set(e.x,t.x,n.x,0,e.y,t.y,n.y,0,e.z,t.z,n.z,0,0,0,0,1),this}extractRotation(e){if(e.determinant()===0)return this.identity();const t=this.elements,n=e.elements,i=1/Ri.setFromMatrixColumn(e,0).length(),s=1/Ri.setFromMatrixColumn(e,1).length(),a=1/Ri.setFromMatrixColumn(e,2).length();return t[0]=n[0]*i,t[1]=n[1]*i,t[2]=n[2]*i,t[3]=0,t[4]=n[4]*s,t[5]=n[5]*s,t[6]=n[6]*s,t[7]=0,t[8]=n[8]*a,t[9]=n[9]*a,t[10]=n[10]*a,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){const t=this.elements,n=e.x,i=e.y,s=e.z,a=Math.cos(n),l=Math.sin(n),c=Math.cos(i),u=Math.sin(i),f=Math.cos(s),o=Math.sin(s);if(e.order==="XYZ"){const h=a*f,d=a*o,p=l*f,_=l*o;t[0]=c*f,t[4]=-c*o,t[8]=u,t[1]=d+p*u,t[5]=h-_*u,t[9]=-l*c,t[2]=_-h*u,t[6]=p+d*u,t[10]=a*c}else if(e.order==="YXZ"){const h=c*f,d=c*o,p=u*f,_=u*o;t[0]=h+_*l,t[4]=p*l-d,t[8]=a*u,t[1]=a*o,t[5]=a*f,t[9]=-l,t[2]=d*l-p,t[6]=_+h*l,t[10]=a*c}else if(e.order==="ZXY"){const h=c*f,d=c*o,p=u*f,_=u*o;t[0]=h-_*l,t[4]=-a*o,t[8]=p+d*l,t[1]=d+p*l,t[5]=a*f,t[9]=_-h*l,t[2]=-a*u,t[6]=l,t[10]=a*c}else if(e.order==="ZYX"){const h=a*f,d=a*o,p=l*f,_=l*o;t[0]=c*f,t[4]=p*u-d,t[8]=h*u+_,t[1]=c*o,t[5]=_*u+h,t[9]=d*u-p,t[2]=-u,t[6]=l*c,t[10]=a*c}else if(e.order==="YZX"){const h=a*c,d=a*u,p=l*c,_=l*u;t[0]=c*f,t[4]=_-h*o,t[8]=p*o+d,t[1]=o,t[5]=a*f,t[9]=-l*f,t[2]=-u*f,t[6]=d*o+p,t[10]=h-_*o}else if(e.order==="XZY"){const h=a*c,d=a*u,p=l*c,_=l*u;t[0]=c*f,t[4]=-o,t[8]=u*f,t[1]=h*o+_,t[5]=a*f,t[9]=d*o-p,t[2]=p*o-d,t[6]=l*f,t[10]=_*o+h}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(_f,e,xf)}lookAt(e,t,n){const i=this.elements;return Zt.subVectors(e,t),Zt.lengthSq()===0&&(Zt.z=1),Zt.normalize(),jn.crossVectors(n,Zt),jn.lengthSq()===0&&(Math.abs(n.z)===1?Zt.x+=1e-4:Zt.z+=1e-4,Zt.normalize(),jn.crossVectors(n,Zt)),jn.normalize(),tr.crossVectors(Zt,jn),i[0]=jn.x,i[4]=tr.x,i[8]=Zt.x,i[1]=jn.y,i[5]=tr.y,i[9]=Zt.y,i[2]=jn.z,i[6]=tr.z,i[10]=Zt.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){const n=e.elements,i=t.elements,s=this.elements,a=n[0],l=n[4],c=n[8],u=n[12],f=n[1],o=n[5],h=n[9],d=n[13],p=n[2],_=n[6],g=n[10],m=n[14],x=n[3],M=n[7],S=n[11],E=n[15],T=i[0],P=i[4],v=i[8],b=i[12],U=i[1],C=i[5],D=i[9],O=i[13],B=i[2],G=i[6],k=i[10],V=i[14],Z=i[3],j=i[7],ae=i[11],ce=i[15];return s[0]=a*T+l*U+c*B+u*Z,s[4]=a*P+l*C+c*G+u*j,s[8]=a*v+l*D+c*k+u*ae,s[12]=a*b+l*O+c*V+u*ce,s[1]=f*T+o*U+h*B+d*Z,s[5]=f*P+o*C+h*G+d*j,s[9]=f*v+o*D+h*k+d*ae,s[13]=f*b+o*O+h*V+d*ce,s[2]=p*T+_*U+g*B+m*Z,s[6]=p*P+_*C+g*G+m*j,s[10]=p*v+_*D+g*k+m*ae,s[14]=p*b+_*O+g*V+m*ce,s[3]=x*T+M*U+S*B+E*Z,s[7]=x*P+M*C+S*G+E*j,s[11]=x*v+M*D+S*k+E*ae,s[15]=x*b+M*O+S*V+E*ce,this}multiplyScalar(e){const t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){const e=this.elements,t=e[0],n=e[4],i=e[8],s=e[12],a=e[1],l=e[5],c=e[9],u=e[13],f=e[2],o=e[6],h=e[10],d=e[14],p=e[3],_=e[7],g=e[11],m=e[15],x=c*d-u*h,M=l*d-u*o,S=l*h-c*o,E=a*d-u*f,T=a*h-c*f,P=a*o-l*f;return t*(_*x-g*M+m*S)-n*(p*x-g*E+m*T)+i*(p*M-_*E+m*P)-s*(p*S-_*T+g*P)}transpose(){const e=this.elements;let t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,n){const i=this.elements;return e.isVector3?(i[12]=e.x,i[13]=e.y,i[14]=e.z):(i[12]=e,i[13]=t,i[14]=n),this}invert(){const e=this.elements,t=e[0],n=e[1],i=e[2],s=e[3],a=e[4],l=e[5],c=e[6],u=e[7],f=e[8],o=e[9],h=e[10],d=e[11],p=e[12],_=e[13],g=e[14],m=e[15],x=t*l-n*a,M=t*c-i*a,S=t*u-s*a,E=n*c-i*l,T=n*u-s*l,P=i*u-s*c,v=f*_-o*p,b=f*g-h*p,U=f*m-d*p,C=o*g-h*_,D=o*m-d*_,O=h*m-d*g,B=x*O-M*D+S*C+E*U-T*b+P*v;if(B===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);const G=1/B;return e[0]=(l*O-c*D+u*C)*G,e[1]=(i*D-n*O-s*C)*G,e[2]=(_*P-g*T+m*E)*G,e[3]=(h*T-o*P-d*E)*G,e[4]=(c*U-a*O-u*b)*G,e[5]=(t*O-i*U+s*b)*G,e[6]=(g*S-p*P-m*M)*G,e[7]=(f*P-h*S+d*M)*G,e[8]=(a*D-l*U+u*v)*G,e[9]=(n*U-t*D-s*v)*G,e[10]=(p*T-_*S+m*x)*G,e[11]=(o*S-f*T-d*x)*G,e[12]=(l*b-a*C-c*v)*G,e[13]=(t*C-n*b+i*v)*G,e[14]=(_*M-p*E-g*x)*G,e[15]=(f*E-o*M+h*x)*G,this}scale(e){const t=this.elements,n=e.x,i=e.y,s=e.z;return t[0]*=n,t[4]*=i,t[8]*=s,t[1]*=n,t[5]*=i,t[9]*=s,t[2]*=n,t[6]*=i,t[10]*=s,t[3]*=n,t[7]*=i,t[11]*=s,this}getMaxScaleOnAxis(){const e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],n=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],i=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,n,i))}makeTranslation(e,t,n){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,n,0,0,0,1),this}makeRotationX(e){const t=Math.cos(e),n=Math.sin(e);return this.set(1,0,0,0,0,t,-n,0,0,n,t,0,0,0,0,1),this}makeRotationY(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,0,n,0,0,1,0,0,-n,0,t,0,0,0,0,1),this}makeRotationZ(e){const t=Math.cos(e),n=Math.sin(e);return this.set(t,-n,0,0,n,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){const n=Math.cos(t),i=Math.sin(t),s=1-n,a=e.x,l=e.y,c=e.z,u=s*a,f=s*l;return this.set(u*a+n,u*l-i*c,u*c+i*l,0,u*l+i*c,f*l+n,f*c-i*a,0,u*c-i*l,f*c+i*a,s*c*c+n,0,0,0,0,1),this}makeScale(e,t,n){return this.set(e,0,0,0,0,t,0,0,0,0,n,0,0,0,0,1),this}makeShear(e,t,n,i,s,a){return this.set(1,n,s,0,e,1,a,0,t,i,1,0,0,0,0,1),this}compose(e,t,n){const i=this.elements,s=t._x,a=t._y,l=t._z,c=t._w,u=s+s,f=a+a,o=l+l,h=s*u,d=s*f,p=s*o,_=a*f,g=a*o,m=l*o,x=c*u,M=c*f,S=c*o,E=n.x,T=n.y,P=n.z;return i[0]=(1-(_+m))*E,i[1]=(d+S)*E,i[2]=(p-M)*E,i[3]=0,i[4]=(d-S)*T,i[5]=(1-(h+m))*T,i[6]=(g+x)*T,i[7]=0,i[8]=(p+M)*P,i[9]=(g-x)*P,i[10]=(1-(h+_))*P,i[11]=0,i[12]=e.x,i[13]=e.y,i[14]=e.z,i[15]=1,this}decompose(e,t,n){const i=this.elements;e.x=i[12],e.y=i[13],e.z=i[14];const s=this.determinant();if(s===0)return n.set(1,1,1),t.identity(),this;let a=Ri.set(i[0],i[1],i[2]).length();const l=Ri.set(i[4],i[5],i[6]).length(),c=Ri.set(i[8],i[9],i[10]).length();s<0&&(a=-a),cn.copy(this);const u=1/a,f=1/l,o=1/c;return cn.elements[0]*=u,cn.elements[1]*=u,cn.elements[2]*=u,cn.elements[4]*=f,cn.elements[5]*=f,cn.elements[6]*=f,cn.elements[8]*=o,cn.elements[9]*=o,cn.elements[10]*=o,t.setFromRotationMatrix(cn),n.x=a,n.y=l,n.z=c,this}makePerspective(e,t,n,i,s,a,l=En,c=!1){const u=this.elements,f=2*s/(t-e),o=2*s/(n-i),h=(t+e)/(t-e),d=(n+i)/(n-i);let p,_;if(c)p=s/(a-s),_=a*s/(a-s);else if(l===En)p=-(a+s)/(a-s),_=-2*a*s/(a-s);else if(l===qs)p=-a/(a-s),_=-a*s/(a-s);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+l);return u[0]=f,u[4]=0,u[8]=h,u[12]=0,u[1]=0,u[5]=o,u[9]=d,u[13]=0,u[2]=0,u[6]=0,u[10]=p,u[14]=_,u[3]=0,u[7]=0,u[11]=-1,u[15]=0,this}makeOrthographic(e,t,n,i,s,a,l=En,c=!1){const u=this.elements,f=2/(t-e),o=2/(n-i),h=-(t+e)/(t-e),d=-(n+i)/(n-i);let p,_;if(c)p=1/(a-s),_=a/(a-s);else if(l===En)p=-2/(a-s),_=-(a+s)/(a-s);else if(l===qs)p=-1/(a-s),_=-s/(a-s);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+l);return u[0]=f,u[4]=0,u[8]=0,u[12]=h,u[1]=0,u[5]=o,u[9]=0,u[13]=d,u[2]=0,u[6]=0,u[10]=p,u[14]=_,u[3]=0,u[7]=0,u[11]=0,u[15]=1,this}equals(e){const t=this.elements,n=e.elements;for(let i=0;i<16;i++)if(t[i]!==n[i])return!1;return!0}fromArray(e,t=0){for(let n=0;n<16;n++)this.elements[n]=e[n+t];return this}toArray(e=[],t=0){const n=this.elements;return e[t]=n[0],e[t+1]=n[1],e[t+2]=n[2],e[t+3]=n[3],e[t+4]=n[4],e[t+5]=n[5],e[t+6]=n[6],e[t+7]=n[7],e[t+8]=n[8],e[t+9]=n[9],e[t+10]=n[10],e[t+11]=n[11],e[t+12]=n[12],e[t+13]=n[13],e[t+14]=n[14],e[t+15]=n[15],e}}const Ri=new R,cn=new De,_f=new R(0,0,0),xf=new R(1,1,1),jn=new R,tr=new R,Zt=new R,yc=new De,Mc=new pt;class qt{constructor(e=0,t=0,n=0,i=qt.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=n,this._order=i}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,n,i=this._order){return this._x=e,this._y=t,this._z=n,this._order=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,n=!0){const i=e.elements,s=i[0],a=i[4],l=i[8],c=i[1],u=i[5],f=i[9],o=i[2],h=i[6],d=i[10];switch(t){case"XYZ":this._y=Math.asin(Ve(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-f,d),this._z=Math.atan2(-a,s)):(this._x=Math.atan2(h,u),this._z=0);break;case"YXZ":this._x=Math.asin(-Ve(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(l,d),this._z=Math.atan2(c,u)):(this._y=Math.atan2(-o,s),this._z=0);break;case"ZXY":this._x=Math.asin(Ve(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(-o,d),this._z=Math.atan2(-a,u)):(this._y=0,this._z=Math.atan2(c,s));break;case"ZYX":this._y=Math.asin(-Ve(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(h,d),this._z=Math.atan2(c,s)):(this._x=0,this._z=Math.atan2(-a,u));break;case"YZX":this._z=Math.asin(Ve(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-f,u),this._y=Math.atan2(-o,s)):(this._x=0,this._y=Math.atan2(l,d));break;case"XZY":this._z=Math.asin(-Ve(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(h,u),this._y=Math.atan2(l,s)):(this._x=Math.atan2(-f,d),this._y=0);break;default:we("Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,n===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,n){return yc.makeRotationFromQuaternion(e),this.setFromRotationMatrix(yc,t,n)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return Mc.setFromEuler(this),this.setFromQuaternion(Mc,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}}qt.DEFAULT_ORDER="XYZ";class yu{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}}let vf=0;const Sc=new R,Ci=new pt,Fn=new De,nr=new R,vs=new R,yf=new R,Mf=new pt,bc=new R(1,0,0),wc=new R(0,1,0),Tc=new R(0,0,1),Ec={type:"added"},Sf={type:"removed"},Pi={type:"childadded",child:null},ma={type:"childremoved",child:null};class je extends us{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:vf++}),this.uuid=mn(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=je.DEFAULT_UP.clone();const e=new R,t=new qt,n=new pt,i=new R(1,1,1);function s(){n.setFromEuler(t,!1)}function a(){t.setFromQuaternion(n,void 0,!1)}t._onChange(s),n._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new De},normalMatrix:{value:new Oe}}),this.matrix=new De,this.matrixWorld=new De,this.matrixAutoUpdate=je.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=je.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new yu,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return Ci.setFromAxisAngle(e,t),this.quaternion.multiply(Ci),this}rotateOnWorldAxis(e,t){return Ci.setFromAxisAngle(e,t),this.quaternion.premultiply(Ci),this}rotateX(e){return this.rotateOnAxis(bc,e)}rotateY(e){return this.rotateOnAxis(wc,e)}rotateZ(e){return this.rotateOnAxis(Tc,e)}translateOnAxis(e,t){return Sc.copy(e).applyQuaternion(this.quaternion),this.position.add(Sc.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(bc,e)}translateY(e){return this.translateOnAxis(wc,e)}translateZ(e){return this.translateOnAxis(Tc,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(Fn.copy(this.matrixWorld).invert())}lookAt(e,t,n){e.isVector3?nr.copy(e):nr.set(e,t,n);const i=this.parent;this.updateWorldMatrix(!0,!1),vs.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Fn.lookAt(vs,nr,this.up):Fn.lookAt(nr,vs,this.up),this.quaternion.setFromRotationMatrix(Fn),i&&(Fn.extractRotation(i.matrixWorld),Ci.setFromRotationMatrix(Fn),this.quaternion.premultiply(Ci.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(Pe("Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(Ec),Pi.child=e,this.dispatchEvent(Pi),Pi.child=null):Pe("Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}const t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(Sf),ma.child=e,this.dispatchEvent(ma),ma.child=null),this}removeFromParent(){const e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),Fn.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),Fn.multiply(e.parent.matrixWorld)),e.applyMatrix4(Fn),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(Ec),Pi.child=e,this.dispatchEvent(Pi),Pi.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let n=0,i=this.children.length;n<i;n++){const a=this.children[n].getObjectByProperty(e,t);if(a!==void 0)return a}}getObjectsByProperty(e,t,n=[]){this[e]===t&&n.push(this);const i=this.children;for(let s=0,a=i.length;s<a;s++)i[s].getObjectsByProperty(e,t,n);return n}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(vs,e,yf),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(vs,Mf,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);const t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}traverse(e){e(this);const t=this.children;for(let n=0,i=t.length;n<i;n++)t[n].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);const t=this.children;for(let n=0,i=t.length;n<i;n++)t[n].traverseVisible(e)}traverseAncestors(e){const t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);const e=this.pivot;if(e!==null){const t=e.x,n=e.y,i=e.z,s=this.matrix.elements;s[12]+=t-s[0]*t-s[4]*n-s[8]*i,s[13]+=n-s[1]*t-s[5]*n-s[9]*i,s[14]+=i-s[2]*t-s[6]*n-s[10]*i}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);const t=this.children;for(let n=0,i=t.length;n<i;n++)t[n].updateMatrixWorld(e)}updateWorldMatrix(e,t){const n=this.parent;if(e===!0&&n!==null&&n.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),t===!0){const i=this.children;for(let s=0,a=i.length;s<a;s++)i[s].updateWorldMatrix(!1,!0)}}toJSON(e){const t=e===void 0||typeof e=="string",n={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});const i={};i.uuid=this.uuid,i.type=this.type,this.name!==""&&(i.name=this.name),this.castShadow===!0&&(i.castShadow=!0),this.receiveShadow===!0&&(i.receiveShadow=!0),this.visible===!1&&(i.visible=!1),this.frustumCulled===!1&&(i.frustumCulled=!1),this.renderOrder!==0&&(i.renderOrder=this.renderOrder),this.static!==!1&&(i.static=this.static),Object.keys(this.userData).length>0&&(i.userData=this.userData),i.layers=this.layers.mask,i.matrix=this.matrix.toArray(),i.up=this.up.toArray(),this.pivot!==null&&(i.pivot=this.pivot.toArray()),this.matrixAutoUpdate===!1&&(i.matrixAutoUpdate=!1),this.morphTargetDictionary!==void 0&&(i.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(i.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(i.type="InstancedMesh",i.count=this.count,i.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(i.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(i.type="BatchedMesh",i.perObjectFrustumCulled=this.perObjectFrustumCulled,i.sortObjects=this.sortObjects,i.drawRanges=this._drawRanges,i.reservedRanges=this._reservedRanges,i.geometryInfo=this._geometryInfo.map(l=>({...l,boundingBox:l.boundingBox?l.boundingBox.toJSON():void 0,boundingSphere:l.boundingSphere?l.boundingSphere.toJSON():void 0})),i.instanceInfo=this._instanceInfo.map(l=>({...l})),i.availableInstanceIds=this._availableInstanceIds.slice(),i.availableGeometryIds=this._availableGeometryIds.slice(),i.nextIndexStart=this._nextIndexStart,i.nextVertexStart=this._nextVertexStart,i.geometryCount=this._geometryCount,i.maxInstanceCount=this._maxInstanceCount,i.maxVertexCount=this._maxVertexCount,i.maxIndexCount=this._maxIndexCount,i.geometryInitialized=this._geometryInitialized,i.matricesTexture=this._matricesTexture.toJSON(e),i.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(i.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(i.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(i.boundingBox=this.boundingBox.toJSON()));function s(l,c){return l[c.uuid]===void 0&&(l[c.uuid]=c.toJSON(e)),c.uuid}if(this.isScene)this.background&&(this.background.isColor?i.background=this.background.toJSON():this.background.isTexture&&(i.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(i.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){i.geometry=s(e.geometries,this.geometry);const l=this.geometry.parameters;if(l!==void 0&&l.shapes!==void 0){const c=l.shapes;if(Array.isArray(c))for(let u=0,f=c.length;u<f;u++){const o=c[u];s(e.shapes,o)}else s(e.shapes,c)}}if(this.isSkinnedMesh&&(i.bindMode=this.bindMode,i.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(s(e.skeletons,this.skeleton),i.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){const l=[];for(let c=0,u=this.material.length;c<u;c++)l.push(s(e.materials,this.material[c]));i.material=l}else i.material=s(e.materials,this.material);if(this.children.length>0){i.children=[];for(let l=0;l<this.children.length;l++)i.children.push(this.children[l].toJSON(e).object)}if(this.animations.length>0){i.animations=[];for(let l=0;l<this.animations.length;l++){const c=this.animations[l];i.animations.push(s(e.animations,c))}}if(t){const l=a(e.geometries),c=a(e.materials),u=a(e.textures),f=a(e.images),o=a(e.shapes),h=a(e.skeletons),d=a(e.animations),p=a(e.nodes);l.length>0&&(n.geometries=l),c.length>0&&(n.materials=c),u.length>0&&(n.textures=u),f.length>0&&(n.images=f),o.length>0&&(n.shapes=o),h.length>0&&(n.skeletons=h),d.length>0&&(n.animations=d),p.length>0&&(n.nodes=p)}return n.object=i,n;function a(l){const c=[];for(const u in l){const f=l[u];delete f.metadata,c.push(f)}return c}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),e.pivot!==null&&(this.pivot=e.pivot.clone()),this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let n=0;n<e.children.length;n++){const i=e.children[n];this.add(i.clone())}return this}}je.DEFAULT_UP=new R(0,1,0);je.DEFAULT_MATRIX_AUTO_UPDATE=!0;je.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;class Ft extends je{constructor(){super(),this.isGroup=!0,this.type="Group"}}const bf={type:"move"};class ga{constructor(){this._targetRay=null,this._grip=null,this._hand=null}getHandSpace(){return this._hand===null&&(this._hand=new Ft,this._hand.matrixAutoUpdate=!1,this._hand.visible=!1,this._hand.joints={},this._hand.inputState={pinching:!1}),this._hand}getTargetRaySpace(){return this._targetRay===null&&(this._targetRay=new Ft,this._targetRay.matrixAutoUpdate=!1,this._targetRay.visible=!1,this._targetRay.hasLinearVelocity=!1,this._targetRay.linearVelocity=new R,this._targetRay.hasAngularVelocity=!1,this._targetRay.angularVelocity=new R),this._targetRay}getGripSpace(){return this._grip===null&&(this._grip=new Ft,this._grip.matrixAutoUpdate=!1,this._grip.visible=!1,this._grip.hasLinearVelocity=!1,this._grip.linearVelocity=new R,this._grip.hasAngularVelocity=!1,this._grip.angularVelocity=new R),this._grip}dispatchEvent(e){return this._targetRay!==null&&this._targetRay.dispatchEvent(e),this._grip!==null&&this._grip.dispatchEvent(e),this._hand!==null&&this._hand.dispatchEvent(e),this}connect(e){if(e&&e.hand){const t=this._hand;if(t)for(const n of e.hand.values())this._getHandJoint(t,n)}return this.dispatchEvent({type:"connected",data:e}),this}disconnect(e){return this.dispatchEvent({type:"disconnected",data:e}),this._targetRay!==null&&(this._targetRay.visible=!1),this._grip!==null&&(this._grip.visible=!1),this._hand!==null&&(this._hand.visible=!1),this}update(e,t,n){let i=null,s=null,a=null;const l=this._targetRay,c=this._grip,u=this._hand;if(e&&t.session.visibilityState!=="visible-blurred"){if(u&&e.hand){a=!0;for(const _ of e.hand.values()){const g=t.getJointPose(_,n),m=this._getHandJoint(u,_);g!==null&&(m.matrix.fromArray(g.transform.matrix),m.matrix.decompose(m.position,m.rotation,m.scale),m.matrixWorldNeedsUpdate=!0,m.jointRadius=g.radius),m.visible=g!==null}const f=u.joints["index-finger-tip"],o=u.joints["thumb-tip"],h=f.position.distanceTo(o.position),d=.02,p=.005;u.inputState.pinching&&h>d+p?(u.inputState.pinching=!1,this.dispatchEvent({type:"pinchend",handedness:e.handedness,target:this})):!u.inputState.pinching&&h<=d-p&&(u.inputState.pinching=!0,this.dispatchEvent({type:"pinchstart",handedness:e.handedness,target:this}))}else c!==null&&e.gripSpace&&(s=t.getPose(e.gripSpace,n),s!==null&&(c.matrix.fromArray(s.transform.matrix),c.matrix.decompose(c.position,c.rotation,c.scale),c.matrixWorldNeedsUpdate=!0,s.linearVelocity?(c.hasLinearVelocity=!0,c.linearVelocity.copy(s.linearVelocity)):c.hasLinearVelocity=!1,s.angularVelocity?(c.hasAngularVelocity=!0,c.angularVelocity.copy(s.angularVelocity)):c.hasAngularVelocity=!1));l!==null&&(i=t.getPose(e.targetRaySpace,n),i===null&&s!==null&&(i=s),i!==null&&(l.matrix.fromArray(i.transform.matrix),l.matrix.decompose(l.position,l.rotation,l.scale),l.matrixWorldNeedsUpdate=!0,i.linearVelocity?(l.hasLinearVelocity=!0,l.linearVelocity.copy(i.linearVelocity)):l.hasLinearVelocity=!1,i.angularVelocity?(l.hasAngularVelocity=!0,l.angularVelocity.copy(i.angularVelocity)):l.hasAngularVelocity=!1,this.dispatchEvent(bf)))}return l!==null&&(l.visible=i!==null),c!==null&&(c.visible=s!==null),u!==null&&(u.visible=a!==null),this}_getHandJoint(e,t){if(e.joints[t.jointName]===void 0){const n=new Ft;n.matrixAutoUpdate=!1,n.visible=!1,e.joints[t.jointName]=n,e.add(n)}return e.joints[t.jointName]}}const Mu={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Zn={h:0,s:0,l:0},ir={h:0,s:0,l:0};function _a(r,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?r+(e-r)*6*t:t<1/2?e:t<2/3?r+(e-r)*6*(2/3-t):r}class le{constructor(e,t,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,n)}set(e,t,n){if(t===void 0&&n===void 0){const i=e;i&&i.isColor?this.copy(i):typeof i=="number"?this.setHex(i):typeof i=="string"&&this.setStyle(i)}else this.setRGB(e,t,n);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=Et){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,We.colorSpaceToWorking(this,t),this}setRGB(e,t,n,i=We.workingColorSpace){return this.r=e,this.g=t,this.b=n,We.colorSpaceToWorking(this,i),this}setHSL(e,t,n,i=We.workingColorSpace){if(e=Rl(e,1),t=Ve(t,0,1),n=Ve(n,0,1),t===0)this.r=this.g=this.b=n;else{const s=n<=.5?n*(1+t):n+t-n*t,a=2*n-s;this.r=_a(a,s,e+1/3),this.g=_a(a,s,e),this.b=_a(a,s,e-1/3)}return We.colorSpaceToWorking(this,i),this}setStyle(e,t=Et){function n(s){s!==void 0&&parseFloat(s)<1&&we("Color: Alpha component of "+e+" will be ignored.")}let i;if(i=/^(\w+)\(([^\)]*)\)/.exec(e)){let s;const a=i[1],l=i[2];switch(a){case"rgb":case"rgba":if(s=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(l))return n(s[4]),this.setRGB(Math.min(255,parseInt(s[1],10))/255,Math.min(255,parseInt(s[2],10))/255,Math.min(255,parseInt(s[3],10))/255,t);if(s=/^\s*(\d+)\%\s*,\s*(\d+)\%\s*,\s*(\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(l))return n(s[4]),this.setRGB(Math.min(100,parseInt(s[1],10))/100,Math.min(100,parseInt(s[2],10))/100,Math.min(100,parseInt(s[3],10))/100,t);break;case"hsl":case"hsla":if(s=/^\s*(\d*\.?\d+)\s*,\s*(\d*\.?\d+)\%\s*,\s*(\d*\.?\d+)\%\s*(?:,\s*(\d*\.?\d+)\s*)?$/.exec(l))return n(s[4]),this.setHSL(parseFloat(s[1])/360,parseFloat(s[2])/100,parseFloat(s[3])/100,t);break;default:we("Color: Unknown color model "+e)}}else if(i=/^\#([A-Fa-f\d]+)$/.exec(e)){const s=i[1],a=s.length;if(a===3)return this.setRGB(parseInt(s.charAt(0),16)/15,parseInt(s.charAt(1),16)/15,parseInt(s.charAt(2),16)/15,t);if(a===6)return this.setHex(parseInt(s,16),t);we("Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=Et){const n=Mu[e.toLowerCase()];return n!==void 0?this.setHex(n,t):we("Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=Wn(e.r),this.g=Wn(e.g),this.b=Wn(e.b),this}copyLinearToSRGB(e){return this.r=Zi(e.r),this.g=Zi(e.g),this.b=Zi(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=Et){return We.workingToColorSpace(zt.copy(this),e),Math.round(Ve(zt.r*255,0,255))*65536+Math.round(Ve(zt.g*255,0,255))*256+Math.round(Ve(zt.b*255,0,255))}getHexString(e=Et){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=We.workingColorSpace){We.workingToColorSpace(zt.copy(this),t);const n=zt.r,i=zt.g,s=zt.b,a=Math.max(n,i,s),l=Math.min(n,i,s);let c,u;const f=(l+a)/2;if(l===a)c=0,u=0;else{const o=a-l;switch(u=f<=.5?o/(a+l):o/(2-a-l),a){case n:c=(i-s)/o+(i<s?6:0);break;case i:c=(s-n)/o+2;break;case s:c=(n-i)/o+4;break}c/=6}return e.h=c,e.s=u,e.l=f,e}getRGB(e,t=We.workingColorSpace){return We.workingToColorSpace(zt.copy(this),t),e.r=zt.r,e.g=zt.g,e.b=zt.b,e}getStyle(e=Et){We.workingToColorSpace(zt.copy(this),e);const t=zt.r,n=zt.g,i=zt.b;return e!==Et?`color(${e} ${t.toFixed(3)} ${n.toFixed(3)} ${i.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(n*255)},${Math.round(i*255)})`}offsetHSL(e,t,n){return this.getHSL(Zn),this.setHSL(Zn.h+e,Zn.s+t,Zn.l+n)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,n){return this.r=e.r+(t.r-e.r)*n,this.g=e.g+(t.g-e.g)*n,this.b=e.b+(t.b-e.b)*n,this}lerpHSL(e,t){this.getHSL(Zn),e.getHSL(ir);const n=ks(Zn.h,ir.h,t),i=ks(Zn.s,ir.s,t),s=ks(Zn.l,ir.l,t);return this.setHSL(n,i,s),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){const t=this.r,n=this.g,i=this.b,s=e.elements;return this.r=s[0]*t+s[3]*n+s[6]*i,this.g=s[1]*t+s[4]*n+s[7]*i,this.b=s[2]*t+s[5]*n+s[8]*i,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}}const zt=new le;le.NAMES=Mu;class Pl{constructor(e,t=1,n=1e3){this.isFog=!0,this.name="",this.color=new le(e),this.near=t,this.far=n}clone(){return new Pl(this.color,this.near,this.far)}toJSON(){return{type:"Fog",name:this.name,color:this.color.getHex(),near:this.near,far:this.far}}}class wf extends je{constructor(){super(),this.isScene=!0,this.type="Scene",this.background=null,this.environment=null,this.fog=null,this.backgroundBlurriness=0,this.backgroundIntensity=1,this.backgroundRotation=new qt,this.environmentIntensity=1,this.environmentRotation=new qt,this.overrideMaterial=null,typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}copy(e,t){return super.copy(e,t),e.background!==null&&(this.background=e.background.clone()),e.environment!==null&&(this.environment=e.environment.clone()),e.fog!==null&&(this.fog=e.fog.clone()),this.backgroundBlurriness=e.backgroundBlurriness,this.backgroundIntensity=e.backgroundIntensity,this.backgroundRotation.copy(e.backgroundRotation),this.environmentIntensity=e.environmentIntensity,this.environmentRotation.copy(e.environmentRotation),e.overrideMaterial!==null&&(this.overrideMaterial=e.overrideMaterial.clone()),this.matrixAutoUpdate=e.matrixAutoUpdate,this}toJSON(e){const t=super.toJSON(e);return this.fog!==null&&(t.object.fog=this.fog.toJSON()),this.backgroundBlurriness>0&&(t.object.backgroundBlurriness=this.backgroundBlurriness),this.backgroundIntensity!==1&&(t.object.backgroundIntensity=this.backgroundIntensity),t.object.backgroundRotation=this.backgroundRotation.toArray(),this.environmentIntensity!==1&&(t.object.environmentIntensity=this.environmentIntensity),t.object.environmentRotation=this.environmentRotation.toArray(),t}}const hn=new R,Un=new R,xa=new R,On=new R,Ii=new R,Li=new R,Ac=new R,va=new R,ya=new R,Ma=new R,Sa=new gt,ba=new gt,wa=new gt;class pn{constructor(e=new R,t=new R,n=new R){this.a=e,this.b=t,this.c=n}static getNormal(e,t,n,i){i.subVectors(n,t),hn.subVectors(e,t),i.cross(hn);const s=i.lengthSq();return s>0?i.multiplyScalar(1/Math.sqrt(s)):i.set(0,0,0)}static getBarycoord(e,t,n,i,s){hn.subVectors(i,t),Un.subVectors(n,t),xa.subVectors(e,t);const a=hn.dot(hn),l=hn.dot(Un),c=hn.dot(xa),u=Un.dot(Un),f=Un.dot(xa),o=a*u-l*l;if(o===0)return s.set(0,0,0),null;const h=1/o,d=(u*c-l*f)*h,p=(a*f-l*c)*h;return s.set(1-d-p,p,d)}static containsPoint(e,t,n,i){return this.getBarycoord(e,t,n,i,On)===null?!1:On.x>=0&&On.y>=0&&On.x+On.y<=1}static getInterpolation(e,t,n,i,s,a,l,c){return this.getBarycoord(e,t,n,i,On)===null?(c.x=0,c.y=0,"z"in c&&(c.z=0),"w"in c&&(c.w=0),null):(c.setScalar(0),c.addScaledVector(s,On.x),c.addScaledVector(a,On.y),c.addScaledVector(l,On.z),c)}static getInterpolatedAttribute(e,t,n,i,s,a){return Sa.setScalar(0),ba.setScalar(0),wa.setScalar(0),Sa.fromBufferAttribute(e,t),ba.fromBufferAttribute(e,n),wa.fromBufferAttribute(e,i),a.setScalar(0),a.addScaledVector(Sa,s.x),a.addScaledVector(ba,s.y),a.addScaledVector(wa,s.z),a}static isFrontFacing(e,t,n,i){return hn.subVectors(n,t),Un.subVectors(e,t),hn.cross(Un).dot(i)<0}set(e,t,n){return this.a.copy(e),this.b.copy(t),this.c.copy(n),this}setFromPointsAndIndices(e,t,n,i){return this.a.copy(e[t]),this.b.copy(e[n]),this.c.copy(e[i]),this}setFromAttributeAndIndices(e,t,n,i){return this.a.fromBufferAttribute(e,t),this.b.fromBufferAttribute(e,n),this.c.fromBufferAttribute(e,i),this}clone(){return new this.constructor().copy(this)}copy(e){return this.a.copy(e.a),this.b.copy(e.b),this.c.copy(e.c),this}getArea(){return hn.subVectors(this.c,this.b),Un.subVectors(this.a,this.b),hn.cross(Un).length()*.5}getMidpoint(e){return e.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(e){return pn.getNormal(this.a,this.b,this.c,e)}getPlane(e){return e.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(e,t){return pn.getBarycoord(e,this.a,this.b,this.c,t)}getInterpolation(e,t,n,i,s){return pn.getInterpolation(e,this.a,this.b,this.c,t,n,i,s)}containsPoint(e){return pn.containsPoint(e,this.a,this.b,this.c)}isFrontFacing(e){return pn.isFrontFacing(this.a,this.b,this.c,e)}intersectsBox(e){return e.intersectsTriangle(this)}closestPointToPoint(e,t){const n=this.a,i=this.b,s=this.c;let a,l;Ii.subVectors(i,n),Li.subVectors(s,n),va.subVectors(e,n);const c=Ii.dot(va),u=Li.dot(va);if(c<=0&&u<=0)return t.copy(n);ya.subVectors(e,i);const f=Ii.dot(ya),o=Li.dot(ya);if(f>=0&&o<=f)return t.copy(i);const h=c*o-f*u;if(h<=0&&c>=0&&f<=0)return a=c/(c-f),t.copy(n).addScaledVector(Ii,a);Ma.subVectors(e,s);const d=Ii.dot(Ma),p=Li.dot(Ma);if(p>=0&&d<=p)return t.copy(s);const _=d*u-c*p;if(_<=0&&u>=0&&p<=0)return l=u/(u-p),t.copy(n).addScaledVector(Li,l);const g=f*p-d*o;if(g<=0&&o-f>=0&&d-p>=0)return Ac.subVectors(s,i),l=(o-f)/(o-f+(d-p)),t.copy(i).addScaledVector(Ac,l);const m=1/(g+_+h);return a=_*m,l=h*m,t.copy(n).addScaledVector(Ii,a).addScaledVector(Li,l)}equals(e){return e.a.equals(this.a)&&e.b.equals(this.b)&&e.c.equals(this.c)}}class qn{constructor(e=new R(1/0,1/0,1/0),t=new R(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t+=3)this.expandByPoint(un.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,n=e.count;t<n;t++)this.expandByPoint(un.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,n=e.length;t<n;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){const n=un.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(n),this.max.copy(e).add(n),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);const n=e.geometry;if(n!==void 0){const s=n.getAttribute("position");if(t===!0&&s!==void 0&&e.isInstancedMesh!==!0)for(let a=0,l=s.count;a<l;a++)e.isMesh===!0?e.getVertexPosition(a,un):un.fromBufferAttribute(s,a),un.applyMatrix4(e.matrixWorld),this.expandByPoint(un);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),sr.copy(e.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),sr.copy(n.boundingBox)),sr.applyMatrix4(e.matrixWorld),this.union(sr)}const i=e.children;for(let s=0,a=i.length;s<a;s++)this.expandByObject(i[s],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,un),un.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,n;return e.normal.x>0?(t=e.normal.x*this.min.x,n=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,n=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,n+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,n+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,n+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,n+=e.normal.z*this.min.z),t<=-e.constant&&n>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(ys),rr.subVectors(this.max,ys),Di.subVectors(e.a,ys),Ni.subVectors(e.b,ys),Fi.subVectors(e.c,ys),Qn.subVectors(Ni,Di),Jn.subVectors(Fi,Ni),ui.subVectors(Di,Fi);let t=[0,-Qn.z,Qn.y,0,-Jn.z,Jn.y,0,-ui.z,ui.y,Qn.z,0,-Qn.x,Jn.z,0,-Jn.x,ui.z,0,-ui.x,-Qn.y,Qn.x,0,-Jn.y,Jn.x,0,-ui.y,ui.x,0];return!Ta(t,Di,Ni,Fi,rr)||(t=[1,0,0,0,1,0,0,0,1],!Ta(t,Di,Ni,Fi,rr))?!1:(ar.crossVectors(Qn,Jn),t=[ar.x,ar.y,ar.z],Ta(t,Di,Ni,Fi,rr))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,un).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(un).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(Bn[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),Bn[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),Bn[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),Bn[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),Bn[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),Bn[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),Bn[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),Bn[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(Bn),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}}const Bn=[new R,new R,new R,new R,new R,new R,new R,new R],un=new R,sr=new qn,Di=new R,Ni=new R,Fi=new R,Qn=new R,Jn=new R,ui=new R,ys=new R,rr=new R,ar=new R,di=new R;function Ta(r,e,t,n,i){for(let s=0,a=r.length-3;s<=a;s+=3){di.fromArray(r,s);const l=i.x*Math.abs(di.x)+i.y*Math.abs(di.y)+i.z*Math.abs(di.z),c=e.dot(di),u=t.dot(di),f=n.dot(di);if(Math.max(-Math.max(c,u,f),Math.min(c,u,f))>l)return!1}return!0}const Gn=Tf();function Tf(){const r=new ArrayBuffer(4),e=new Float32Array(r),t=new Uint32Array(r),n=new Uint32Array(512),i=new Uint32Array(512);for(let c=0;c<256;++c){const u=c-127;u<-27?(n[c]=0,n[c|256]=32768,i[c]=24,i[c|256]=24):u<-14?(n[c]=1024>>-u-14,n[c|256]=1024>>-u-14|32768,i[c]=-u-1,i[c|256]=-u-1):u<=15?(n[c]=u+15<<10,n[c|256]=u+15<<10|32768,i[c]=13,i[c|256]=13):u<128?(n[c]=31744,n[c|256]=64512,i[c]=24,i[c|256]=24):(n[c]=31744,n[c|256]=64512,i[c]=13,i[c|256]=13)}const s=new Uint32Array(2048),a=new Uint32Array(64),l=new Uint32Array(64);for(let c=1;c<1024;++c){let u=c<<13,f=0;for(;(u&8388608)===0;)u<<=1,f-=8388608;u&=-8388609,f+=947912704,s[c]=u|f}for(let c=1024;c<2048;++c)s[c]=939524096+(c-1024<<13);for(let c=1;c<31;++c)a[c]=c<<23;a[31]=1199570944,a[32]=2147483648;for(let c=33;c<63;++c)a[c]=2147483648+(c-32<<23);a[63]=3347054592;for(let c=1;c<64;++c)c!==32&&(l[c]=1024);return{floatView:e,uint32View:t,baseTable:n,shiftTable:i,mantissaTable:s,exponentTable:a,offsetTable:l}}function Ef(r){Math.abs(r)>65504&&we("DataUtils.toHalfFloat(): Value out of range."),r=Ve(r,-65504,65504),Gn.floatView[0]=r;const e=Gn.uint32View[0],t=e>>23&511;return Gn.baseTable[t]+((e&8388607)>>Gn.shiftTable[t])}function Af(r){const e=r>>10;return Gn.uint32View[0]=Gn.mantissaTable[Gn.offsetTable[e]+(r&1023)]+Gn.exponentTable[e],Gn.floatView[0]}class Rf{static toHalfFloat(e){return Ef(e)}static fromHalfFloat(e){return Af(e)}}const Tt=new R,or=new Ee;let Cf=0;class mt{constructor(e,t,n=!1){if(Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:Cf++}),this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=n,this.usage=Qo,this.updateRanges=[],this.gpuType=an,this.version=0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this}copyAt(e,t,n){e*=this.itemSize,n*=t.itemSize;for(let i=0,s=this.itemSize;i<s;i++)this.array[e+i]=t.array[n+i];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,n=this.count;t<n;t++)or.fromBufferAttribute(this,t),or.applyMatrix3(e),this.setXY(t,or.x,or.y);else if(this.itemSize===3)for(let t=0,n=this.count;t<n;t++)Tt.fromBufferAttribute(this,t),Tt.applyMatrix3(e),this.setXYZ(t,Tt.x,Tt.y,Tt.z);return this}applyMatrix4(e){for(let t=0,n=this.count;t<n;t++)Tt.fromBufferAttribute(this,t),Tt.applyMatrix4(e),this.setXYZ(t,Tt.x,Tt.y,Tt.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)Tt.fromBufferAttribute(this,t),Tt.applyNormalMatrix(e),this.setXYZ(t,Tt.x,Tt.y,Tt.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)Tt.fromBufferAttribute(this,t),Tt.transformDirection(e),this.setXYZ(t,Tt.x,Tt.y,Tt.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let n=this.array[e*this.itemSize+t];return this.normalized&&(n=fn(n,this.array)),n}setComponent(e,t,n){return this.normalized&&(n=nt(n,this.array)),this.array[e*this.itemSize+t]=n,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=fn(t,this.array)),t}setX(e,t){return this.normalized&&(t=nt(t,this.array)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=fn(t,this.array)),t}setY(e,t){return this.normalized&&(t=nt(t,this.array)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=fn(t,this.array)),t}setZ(e,t){return this.normalized&&(t=nt(t,this.array)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=fn(t,this.array)),t}setW(e,t){return this.normalized&&(t=nt(t,this.array)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,n){return e*=this.itemSize,this.normalized&&(t=nt(t,this.array),n=nt(n,this.array)),this.array[e+0]=t,this.array[e+1]=n,this}setXYZ(e,t,n,i){return e*=this.itemSize,this.normalized&&(t=nt(t,this.array),n=nt(n,this.array),i=nt(i,this.array)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=i,this}setXYZW(e,t,n,i,s){return e*=this.itemSize,this.normalized&&(t=nt(t,this.array),n=nt(n,this.array),i=nt(i,this.array),s=nt(s,this.array)),this.array[e+0]=t,this.array[e+1]=n,this.array[e+2]=i,this.array[e+3]=s,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){const e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return this.name!==""&&(e.name=this.name),this.usage!==Qo&&(e.usage=this.usage),e}}class Su extends mt{constructor(e,t,n){super(new Uint16Array(e),t,n)}}class bu extends mt{constructor(e,t,n){super(new Uint32Array(e),t,n)}}class st extends mt{constructor(e,t,n){super(new Float32Array(e),t,n)}}const Pf=new qn,Ms=new R,Ea=new R;class Ln{constructor(e=new R,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){const n=this.center;t!==void 0?n.copy(t):Pf.setFromPoints(e).getCenter(n);let i=0;for(let s=0,a=e.length;s<a;s++)i=Math.max(i,n.distanceToSquared(e[s]));return this.radius=Math.sqrt(i),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){const t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){const n=this.center.distanceToSquared(e);return t.copy(e),n>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;Ms.subVectors(e,this.center);const t=Ms.lengthSq();if(t>this.radius*this.radius){const n=Math.sqrt(t),i=(n-this.radius)*.5;this.center.addScaledVector(Ms,i/n),this.radius+=i}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(Ea.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(Ms.copy(e.center).add(Ea)),this.expandByPoint(Ms.copy(e.center).sub(Ea))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}}let If=0;const tn=new De,Aa=new je,Ui=new R,Qt=new qn,Ss=new qn,Nt=new R;class xt extends us{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:If++}),this.uuid=mn(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={}}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new(Hd(e)?bu:Su)(e,1):this.index=e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,n=0){this.groups.push({start:e,count:t,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){const t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);const n=this.attributes.normal;if(n!==void 0){const s=new Oe().getNormalMatrix(e);n.applyNormalMatrix(s),n.needsUpdate=!0}const i=this.attributes.tangent;return i!==void 0&&(i.transformDirection(e),i.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this}applyQuaternion(e){return tn.makeRotationFromQuaternion(e),this.applyMatrix4(tn),this}rotateX(e){return tn.makeRotationX(e),this.applyMatrix4(tn),this}rotateY(e){return tn.makeRotationY(e),this.applyMatrix4(tn),this}rotateZ(e){return tn.makeRotationZ(e),this.applyMatrix4(tn),this}translate(e,t,n){return tn.makeTranslation(e,t,n),this.applyMatrix4(tn),this}scale(e,t,n){return tn.makeScale(e,t,n),this.applyMatrix4(tn),this}lookAt(e){return Aa.lookAt(e),Aa.updateMatrix(),this.applyMatrix4(Aa.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Ui).negate(),this.translate(Ui.x,Ui.y,Ui.z),this}setFromPoints(e){const t=this.getAttribute("position");if(t===void 0){const n=[];for(let i=0,s=e.length;i<s;i++){const a=e[i];n.push(a.x,a.y,a.z||0)}this.setAttribute("position",new st(n,3))}else{const n=Math.min(e.length,t.count);for(let i=0;i<n;i++){const s=e[i];t.setXYZ(i,s.x,s.y,s.z||0)}e.length>t.count&&we("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new qn);const e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){Pe("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new R(-1/0,-1/0,-1/0),new R(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let n=0,i=t.length;n<i;n++){const s=t[n];Qt.setFromBufferAttribute(s),this.morphTargetsRelative?(Nt.addVectors(this.boundingBox.min,Qt.min),this.boundingBox.expandByPoint(Nt),Nt.addVectors(this.boundingBox.max,Qt.max),this.boundingBox.expandByPoint(Nt)):(this.boundingBox.expandByPoint(Qt.min),this.boundingBox.expandByPoint(Qt.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&Pe('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Ln);const e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){Pe("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new R,1/0);return}if(e){const n=this.boundingSphere.center;if(Qt.setFromBufferAttribute(e),t)for(let s=0,a=t.length;s<a;s++){const l=t[s];Ss.setFromBufferAttribute(l),this.morphTargetsRelative?(Nt.addVectors(Qt.min,Ss.min),Qt.expandByPoint(Nt),Nt.addVectors(Qt.max,Ss.max),Qt.expandByPoint(Nt)):(Qt.expandByPoint(Ss.min),Qt.expandByPoint(Ss.max))}Qt.getCenter(n);let i=0;for(let s=0,a=e.count;s<a;s++)Nt.fromBufferAttribute(e,s),i=Math.max(i,n.distanceToSquared(Nt));if(t)for(let s=0,a=t.length;s<a;s++){const l=t[s],c=this.morphTargetsRelative;for(let u=0,f=l.count;u<f;u++)Nt.fromBufferAttribute(l,u),c&&(Ui.fromBufferAttribute(e,u),Nt.add(Ui)),i=Math.max(i,n.distanceToSquared(Nt))}this.boundingSphere.radius=Math.sqrt(i),isNaN(this.boundingSphere.radius)&&Pe('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){const e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){Pe("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}const n=t.position,i=t.normal,s=t.uv;this.hasAttribute("tangent")===!1&&this.setAttribute("tangent",new mt(new Float32Array(4*n.count),4));const a=this.getAttribute("tangent"),l=[],c=[];for(let v=0;v<n.count;v++)l[v]=new R,c[v]=new R;const u=new R,f=new R,o=new R,h=new Ee,d=new Ee,p=new Ee,_=new R,g=new R;function m(v,b,U){u.fromBufferAttribute(n,v),f.fromBufferAttribute(n,b),o.fromBufferAttribute(n,U),h.fromBufferAttribute(s,v),d.fromBufferAttribute(s,b),p.fromBufferAttribute(s,U),f.sub(u),o.sub(u),d.sub(h),p.sub(h);const C=1/(d.x*p.y-p.x*d.y);isFinite(C)&&(_.copy(f).multiplyScalar(p.y).addScaledVector(o,-d.y).multiplyScalar(C),g.copy(o).multiplyScalar(d.x).addScaledVector(f,-p.x).multiplyScalar(C),l[v].add(_),l[b].add(_),l[U].add(_),c[v].add(g),c[b].add(g),c[U].add(g))}let x=this.groups;x.length===0&&(x=[{start:0,count:e.count}]);for(let v=0,b=x.length;v<b;++v){const U=x[v],C=U.start,D=U.count;for(let O=C,B=C+D;O<B;O+=3)m(e.getX(O+0),e.getX(O+1),e.getX(O+2))}const M=new R,S=new R,E=new R,T=new R;function P(v){E.fromBufferAttribute(i,v),T.copy(E);const b=l[v];M.copy(b),M.sub(E.multiplyScalar(E.dot(b))).normalize(),S.crossVectors(T,b);const C=S.dot(c[v])<0?-1:1;a.setXYZW(v,M.x,M.y,M.z,C)}for(let v=0,b=x.length;v<b;++v){const U=x[v],C=U.start,D=U.count;for(let O=C,B=C+D;O<B;O+=3)P(e.getX(O+0)),P(e.getX(O+1)),P(e.getX(O+2))}}computeVertexNormals(){const e=this.index,t=this.getAttribute("position");if(t!==void 0){let n=this.getAttribute("normal");if(n===void 0)n=new mt(new Float32Array(t.count*3),3),this.setAttribute("normal",n);else for(let h=0,d=n.count;h<d;h++)n.setXYZ(h,0,0,0);const i=new R,s=new R,a=new R,l=new R,c=new R,u=new R,f=new R,o=new R;if(e)for(let h=0,d=e.count;h<d;h+=3){const p=e.getX(h+0),_=e.getX(h+1),g=e.getX(h+2);i.fromBufferAttribute(t,p),s.fromBufferAttribute(t,_),a.fromBufferAttribute(t,g),f.subVectors(a,s),o.subVectors(i,s),f.cross(o),l.fromBufferAttribute(n,p),c.fromBufferAttribute(n,_),u.fromBufferAttribute(n,g),l.add(f),c.add(f),u.add(f),n.setXYZ(p,l.x,l.y,l.z),n.setXYZ(_,c.x,c.y,c.z),n.setXYZ(g,u.x,u.y,u.z)}else for(let h=0,d=t.count;h<d;h+=3)i.fromBufferAttribute(t,h+0),s.fromBufferAttribute(t,h+1),a.fromBufferAttribute(t,h+2),f.subVectors(a,s),o.subVectors(i,s),f.cross(o),n.setXYZ(h+0,f.x,f.y,f.z),n.setXYZ(h+1,f.x,f.y,f.z),n.setXYZ(h+2,f.x,f.y,f.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){const e=this.attributes.normal;for(let t=0,n=e.count;t<n;t++)Nt.fromBufferAttribute(e,t),Nt.normalize(),e.setXYZ(t,Nt.x,Nt.y,Nt.z)}toNonIndexed(){function e(l,c){const u=l.array,f=l.itemSize,o=l.normalized,h=new u.constructor(c.length*f);let d=0,p=0;for(let _=0,g=c.length;_<g;_++){l.isInterleavedBufferAttribute?d=c[_]*l.data.stride+l.offset:d=c[_]*f;for(let m=0;m<f;m++)h[p++]=u[d++]}return new mt(h,f,o)}if(this.index===null)return we("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;const t=new xt,n=this.index.array,i=this.attributes;for(const l in i){const c=i[l],u=e(c,n);t.setAttribute(l,u)}const s=this.morphAttributes;for(const l in s){const c=[],u=s[l];for(let f=0,o=u.length;f<o;f++){const h=u[f],d=e(h,n);c.push(d)}t.morphAttributes[l]=c}t.morphTargetsRelative=this.morphTargetsRelative;const a=this.groups;for(let l=0,c=a.length;l<c;l++){const u=a[l];t.addGroup(u.start,u.count,u.materialIndex)}return t}toJSON(){const e={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.type,this.name!==""&&(e.name=this.name),Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0){const c=this.parameters;for(const u in c)c[u]!==void 0&&(e[u]=c[u]);return e}e.data={attributes:{}};const t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});const n=this.attributes;for(const c in n){const u=n[c];e.data.attributes[c]=u.toJSON(e.data)}const i={};let s=!1;for(const c in this.morphAttributes){const u=this.morphAttributes[c],f=[];for(let o=0,h=u.length;o<h;o++){const d=u[o];f.push(d.toJSON(e.data))}f.length>0&&(i[c]=f,s=!0)}s&&(e.data.morphAttributes=i,e.data.morphTargetsRelative=this.morphTargetsRelative);const a=this.groups;a.length>0&&(e.data.groups=JSON.parse(JSON.stringify(a)));const l=this.boundingSphere;return l!==null&&(e.data.boundingSphere=l.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;const t={};this.name=e.name;const n=e.index;n!==null&&this.setIndex(n.clone());const i=e.attributes;for(const u in i){const f=i[u];this.setAttribute(u,f.clone(t))}const s=e.morphAttributes;for(const u in s){const f=[],o=s[u];for(let h=0,d=o.length;h<d;h++)f.push(o[h].clone(t));this.morphAttributes[u]=f}this.morphTargetsRelative=e.morphTargetsRelative;const a=e.groups;for(let u=0,f=a.length;u<f;u++){const o=a[u];this.addGroup(o.start,o.count,o.materialIndex)}const l=e.boundingBox;l!==null&&(this.boundingBox=l.clone());const c=e.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this}dispose(){this.dispatchEvent({type:"dispose"})}}class Lf{constructor(e,t){this.isInterleavedBuffer=!0,this.array=e,this.stride=t,this.count=e!==void 0?e.length/t:0,this.usage=Qo,this.updateRanges=[],this.version=0,this.uuid=mn()}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.array=new e.array.constructor(e.array),this.count=e.count,this.stride=e.stride,this.usage=e.usage,this}copyAt(e,t,n){e*=this.stride,n*=t.stride;for(let i=0,s=this.stride;i<s;i++)this.array[e+i]=t.array[n+i];return this}set(e,t=0){return this.array.set(e,t),this}clone(e){e.arrayBuffers===void 0&&(e.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=mn()),e.arrayBuffers[this.array.buffer._uuid]===void 0&&(e.arrayBuffers[this.array.buffer._uuid]=this.array.slice(0).buffer);const t=new this.array.constructor(e.arrayBuffers[this.array.buffer._uuid]),n=new this.constructor(t,this.stride);return n.setUsage(this.usage),n}onUpload(e){return this.onUploadCallback=e,this}toJSON(e){return e.arrayBuffers===void 0&&(e.arrayBuffers={}),this.array.buffer._uuid===void 0&&(this.array.buffer._uuid=mn()),e.arrayBuffers[this.array.buffer._uuid]===void 0&&(e.arrayBuffers[this.array.buffer._uuid]=Array.from(new Uint32Array(this.array.buffer))),{uuid:this.uuid,buffer:this.array.buffer._uuid,type:this.array.constructor.name,stride:this.stride}}}const Gt=new R;class Il{constructor(e,t,n,i=!1){this.isInterleavedBufferAttribute=!0,this.name="",this.data=e,this.itemSize=t,this.offset=n,this.normalized=i}get count(){return this.data.count}get array(){return this.data.array}set needsUpdate(e){this.data.needsUpdate=e}applyMatrix4(e){for(let t=0,n=this.data.count;t<n;t++)Gt.fromBufferAttribute(this,t),Gt.applyMatrix4(e),this.setXYZ(t,Gt.x,Gt.y,Gt.z);return this}applyNormalMatrix(e){for(let t=0,n=this.count;t<n;t++)Gt.fromBufferAttribute(this,t),Gt.applyNormalMatrix(e),this.setXYZ(t,Gt.x,Gt.y,Gt.z);return this}transformDirection(e){for(let t=0,n=this.count;t<n;t++)Gt.fromBufferAttribute(this,t),Gt.transformDirection(e),this.setXYZ(t,Gt.x,Gt.y,Gt.z);return this}getComponent(e,t){let n=this.array[e*this.data.stride+this.offset+t];return this.normalized&&(n=fn(n,this.array)),n}setComponent(e,t,n){return this.normalized&&(n=nt(n,this.array)),this.data.array[e*this.data.stride+this.offset+t]=n,this}setX(e,t){return this.normalized&&(t=nt(t,this.array)),this.data.array[e*this.data.stride+this.offset]=t,this}setY(e,t){return this.normalized&&(t=nt(t,this.array)),this.data.array[e*this.data.stride+this.offset+1]=t,this}setZ(e,t){return this.normalized&&(t=nt(t,this.array)),this.data.array[e*this.data.stride+this.offset+2]=t,this}setW(e,t){return this.normalized&&(t=nt(t,this.array)),this.data.array[e*this.data.stride+this.offset+3]=t,this}getX(e){let t=this.data.array[e*this.data.stride+this.offset];return this.normalized&&(t=fn(t,this.array)),t}getY(e){let t=this.data.array[e*this.data.stride+this.offset+1];return this.normalized&&(t=fn(t,this.array)),t}getZ(e){let t=this.data.array[e*this.data.stride+this.offset+2];return this.normalized&&(t=fn(t,this.array)),t}getW(e){let t=this.data.array[e*this.data.stride+this.offset+3];return this.normalized&&(t=fn(t,this.array)),t}setXY(e,t,n){return e=e*this.data.stride+this.offset,this.normalized&&(t=nt(t,this.array),n=nt(n,this.array)),this.data.array[e+0]=t,this.data.array[e+1]=n,this}setXYZ(e,t,n,i){return e=e*this.data.stride+this.offset,this.normalized&&(t=nt(t,this.array),n=nt(n,this.array),i=nt(i,this.array)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=i,this}setXYZW(e,t,n,i,s){return e=e*this.data.stride+this.offset,this.normalized&&(t=nt(t,this.array),n=nt(n,this.array),i=nt(i,this.array),s=nt(s,this.array)),this.data.array[e+0]=t,this.data.array[e+1]=n,this.data.array[e+2]=i,this.data.array[e+3]=s,this}clone(e){if(e===void 0){Yr("InterleavedBufferAttribute.clone(): Cloning an interleaved buffer attribute will de-interleave buffer data.");const t=[];for(let n=0;n<this.count;n++){const i=n*this.data.stride+this.offset;for(let s=0;s<this.itemSize;s++)t.push(this.data.array[i+s])}return new mt(new this.array.constructor(t),this.itemSize,this.normalized)}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.clone(e)),new Il(e.interleavedBuffers[this.data.uuid],this.itemSize,this.offset,this.normalized)}toJSON(e){if(e===void 0){Yr("InterleavedBufferAttribute.toJSON(): Serializing an interleaved buffer attribute will de-interleave buffer data.");const t=[];for(let n=0;n<this.count;n++){const i=n*this.data.stride+this.offset;for(let s=0;s<this.itemSize;s++)t.push(this.data.array[i+s])}return{itemSize:this.itemSize,type:this.array.constructor.name,array:t,normalized:this.normalized}}else return e.interleavedBuffers===void 0&&(e.interleavedBuffers={}),e.interleavedBuffers[this.data.uuid]===void 0&&(e.interleavedBuffers[this.data.uuid]=this.data.toJSON(e)),{isInterleavedBufferAttribute:!0,itemSize:this.itemSize,data:this.data.uuid,offset:this.offset,normalized:this.normalized}}}let Df=0;class gn extends us{constructor(){super(),this.isMaterial=!0,Object.defineProperty(this,"id",{value:Df++}),this.uuid=mn(),this.name="",this.type="Material",this.blending=ji,this.side=on,this.vertexColors=!1,this.opacity=1,this.transparent=!1,this.alphaHash=!1,this.blendSrc=co,this.blendDst=ho,this.blendEquation=yi,this.blendSrcAlpha=null,this.blendDstAlpha=null,this.blendEquationAlpha=null,this.blendColor=new le(0,0,0),this.blendAlpha=0,this.depthFunc=es,this.depthTest=!0,this.depthWrite=!0,this.stencilWriteMask=255,this.stencilFunc=fc,this.stencilRef=0,this.stencilFuncMask=255,this.stencilFail=Ei,this.stencilZFail=Ei,this.stencilZPass=Ei,this.stencilWrite=!1,this.clippingPlanes=null,this.clipIntersection=!1,this.clipShadows=!1,this.shadowSide=null,this.colorWrite=!0,this.precision=null,this.polygonOffset=!1,this.polygonOffsetFactor=0,this.polygonOffsetUnits=0,this.dithering=!1,this.alphaToCoverage=!1,this.premultipliedAlpha=!1,this.forceSinglePass=!1,this.allowOverride=!0,this.visible=!0,this.toneMapped=!0,this.userData={},this.version=0,this._alphaTest=0}get alphaTest(){return this._alphaTest}set alphaTest(e){this._alphaTest>0!=e>0&&this.version++,this._alphaTest=e}onBeforeRender(){}onBeforeCompile(){}customProgramCacheKey(){return this.onBeforeCompile.toString()}setValues(e){if(e!==void 0)for(const t in e){const n=e[t];if(n===void 0){we(`Material: parameter '${t}' has value of undefined.`);continue}const i=this[t];if(i===void 0){we(`Material: '${t}' is not a property of THREE.${this.type}.`);continue}i&&i.isColor?i.set(n):i&&i.isVector3&&n&&n.isVector3?i.copy(n):this[t]=n}}toJSON(e){const t=e===void 0||typeof e=="string";t&&(e={textures:{},images:{}});const n={metadata:{version:4.7,type:"Material",generator:"Material.toJSON"}};n.uuid=this.uuid,n.type=this.type,this.name!==""&&(n.name=this.name),this.color&&this.color.isColor&&(n.color=this.color.getHex()),this.roughness!==void 0&&(n.roughness=this.roughness),this.metalness!==void 0&&(n.metalness=this.metalness),this.sheen!==void 0&&(n.sheen=this.sheen),this.sheenColor&&this.sheenColor.isColor&&(n.sheenColor=this.sheenColor.getHex()),this.sheenRoughness!==void 0&&(n.sheenRoughness=this.sheenRoughness),this.emissive&&this.emissive.isColor&&(n.emissive=this.emissive.getHex()),this.emissiveIntensity!==void 0&&this.emissiveIntensity!==1&&(n.emissiveIntensity=this.emissiveIntensity),this.specular&&this.specular.isColor&&(n.specular=this.specular.getHex()),this.specularIntensity!==void 0&&(n.specularIntensity=this.specularIntensity),this.specularColor&&this.specularColor.isColor&&(n.specularColor=this.specularColor.getHex()),this.shininess!==void 0&&(n.shininess=this.shininess),this.clearcoat!==void 0&&(n.clearcoat=this.clearcoat),this.clearcoatRoughness!==void 0&&(n.clearcoatRoughness=this.clearcoatRoughness),this.clearcoatMap&&this.clearcoatMap.isTexture&&(n.clearcoatMap=this.clearcoatMap.toJSON(e).uuid),this.clearcoatRoughnessMap&&this.clearcoatRoughnessMap.isTexture&&(n.clearcoatRoughnessMap=this.clearcoatRoughnessMap.toJSON(e).uuid),this.clearcoatNormalMap&&this.clearcoatNormalMap.isTexture&&(n.clearcoatNormalMap=this.clearcoatNormalMap.toJSON(e).uuid,n.clearcoatNormalScale=this.clearcoatNormalScale.toArray()),this.sheenColorMap&&this.sheenColorMap.isTexture&&(n.sheenColorMap=this.sheenColorMap.toJSON(e).uuid),this.sheenRoughnessMap&&this.sheenRoughnessMap.isTexture&&(n.sheenRoughnessMap=this.sheenRoughnessMap.toJSON(e).uuid),this.dispersion!==void 0&&(n.dispersion=this.dispersion),this.iridescence!==void 0&&(n.iridescence=this.iridescence),this.iridescenceIOR!==void 0&&(n.iridescenceIOR=this.iridescenceIOR),this.iridescenceThicknessRange!==void 0&&(n.iridescenceThicknessRange=this.iridescenceThicknessRange),this.iridescenceMap&&this.iridescenceMap.isTexture&&(n.iridescenceMap=this.iridescenceMap.toJSON(e).uuid),this.iridescenceThicknessMap&&this.iridescenceThicknessMap.isTexture&&(n.iridescenceThicknessMap=this.iridescenceThicknessMap.toJSON(e).uuid),this.anisotropy!==void 0&&(n.anisotropy=this.anisotropy),this.anisotropyRotation!==void 0&&(n.anisotropyRotation=this.anisotropyRotation),this.anisotropyMap&&this.anisotropyMap.isTexture&&(n.anisotropyMap=this.anisotropyMap.toJSON(e).uuid),this.map&&this.map.isTexture&&(n.map=this.map.toJSON(e).uuid),this.matcap&&this.matcap.isTexture&&(n.matcap=this.matcap.toJSON(e).uuid),this.alphaMap&&this.alphaMap.isTexture&&(n.alphaMap=this.alphaMap.toJSON(e).uuid),this.lightMap&&this.lightMap.isTexture&&(n.lightMap=this.lightMap.toJSON(e).uuid,n.lightMapIntensity=this.lightMapIntensity),this.aoMap&&this.aoMap.isTexture&&(n.aoMap=this.aoMap.toJSON(e).uuid,n.aoMapIntensity=this.aoMapIntensity),this.bumpMap&&this.bumpMap.isTexture&&(n.bumpMap=this.bumpMap.toJSON(e).uuid,n.bumpScale=this.bumpScale),this.normalMap&&this.normalMap.isTexture&&(n.normalMap=this.normalMap.toJSON(e).uuid,n.normalMapType=this.normalMapType,n.normalScale=this.normalScale.toArray()),this.displacementMap&&this.displacementMap.isTexture&&(n.displacementMap=this.displacementMap.toJSON(e).uuid,n.displacementScale=this.displacementScale,n.displacementBias=this.displacementBias),this.roughnessMap&&this.roughnessMap.isTexture&&(n.roughnessMap=this.roughnessMap.toJSON(e).uuid),this.metalnessMap&&this.metalnessMap.isTexture&&(n.metalnessMap=this.metalnessMap.toJSON(e).uuid),this.emissiveMap&&this.emissiveMap.isTexture&&(n.emissiveMap=this.emissiveMap.toJSON(e).uuid),this.specularMap&&this.specularMap.isTexture&&(n.specularMap=this.specularMap.toJSON(e).uuid),this.specularIntensityMap&&this.specularIntensityMap.isTexture&&(n.specularIntensityMap=this.specularIntensityMap.toJSON(e).uuid),this.specularColorMap&&this.specularColorMap.isTexture&&(n.specularColorMap=this.specularColorMap.toJSON(e).uuid),this.envMap&&this.envMap.isTexture&&(n.envMap=this.envMap.toJSON(e).uuid,this.combine!==void 0&&(n.combine=this.combine)),this.envMapRotation!==void 0&&(n.envMapRotation=this.envMapRotation.toArray()),this.envMapIntensity!==void 0&&(n.envMapIntensity=this.envMapIntensity),this.reflectivity!==void 0&&(n.reflectivity=this.reflectivity),this.refractionRatio!==void 0&&(n.refractionRatio=this.refractionRatio),this.gradientMap&&this.gradientMap.isTexture&&(n.gradientMap=this.gradientMap.toJSON(e).uuid),this.transmission!==void 0&&(n.transmission=this.transmission),this.transmissionMap&&this.transmissionMap.isTexture&&(n.transmissionMap=this.transmissionMap.toJSON(e).uuid),this.thickness!==void 0&&(n.thickness=this.thickness),this.thicknessMap&&this.thicknessMap.isTexture&&(n.thicknessMap=this.thicknessMap.toJSON(e).uuid),this.attenuationDistance!==void 0&&this.attenuationDistance!==1/0&&(n.attenuationDistance=this.attenuationDistance),this.attenuationColor!==void 0&&(n.attenuationColor=this.attenuationColor.getHex()),this.size!==void 0&&(n.size=this.size),this.shadowSide!==null&&(n.shadowSide=this.shadowSide),this.sizeAttenuation!==void 0&&(n.sizeAttenuation=this.sizeAttenuation),this.blending!==ji&&(n.blending=this.blending),this.side!==on&&(n.side=this.side),this.vertexColors===!0&&(n.vertexColors=!0),this.opacity<1&&(n.opacity=this.opacity),this.transparent===!0&&(n.transparent=!0),this.blendSrc!==co&&(n.blendSrc=this.blendSrc),this.blendDst!==ho&&(n.blendDst=this.blendDst),this.blendEquation!==yi&&(n.blendEquation=this.blendEquation),this.blendSrcAlpha!==null&&(n.blendSrcAlpha=this.blendSrcAlpha),this.blendDstAlpha!==null&&(n.blendDstAlpha=this.blendDstAlpha),this.blendEquationAlpha!==null&&(n.blendEquationAlpha=this.blendEquationAlpha),this.blendColor&&this.blendColor.isColor&&(n.blendColor=this.blendColor.getHex()),this.blendAlpha!==0&&(n.blendAlpha=this.blendAlpha),this.depthFunc!==es&&(n.depthFunc=this.depthFunc),this.depthTest===!1&&(n.depthTest=this.depthTest),this.depthWrite===!1&&(n.depthWrite=this.depthWrite),this.colorWrite===!1&&(n.colorWrite=this.colorWrite),this.stencilWriteMask!==255&&(n.stencilWriteMask=this.stencilWriteMask),this.stencilFunc!==fc&&(n.stencilFunc=this.stencilFunc),this.stencilRef!==0&&(n.stencilRef=this.stencilRef),this.stencilFuncMask!==255&&(n.stencilFuncMask=this.stencilFuncMask),this.stencilFail!==Ei&&(n.stencilFail=this.stencilFail),this.stencilZFail!==Ei&&(n.stencilZFail=this.stencilZFail),this.stencilZPass!==Ei&&(n.stencilZPass=this.stencilZPass),this.stencilWrite===!0&&(n.stencilWrite=this.stencilWrite),this.rotation!==void 0&&this.rotation!==0&&(n.rotation=this.rotation),this.polygonOffset===!0&&(n.polygonOffset=!0),this.polygonOffsetFactor!==0&&(n.polygonOffsetFactor=this.polygonOffsetFactor),this.polygonOffsetUnits!==0&&(n.polygonOffsetUnits=this.polygonOffsetUnits),this.linewidth!==void 0&&this.linewidth!==1&&(n.linewidth=this.linewidth),this.dashSize!==void 0&&(n.dashSize=this.dashSize),this.gapSize!==void 0&&(n.gapSize=this.gapSize),this.scale!==void 0&&(n.scale=this.scale),this.dithering===!0&&(n.dithering=!0),this.alphaTest>0&&(n.alphaTest=this.alphaTest),this.alphaHash===!0&&(n.alphaHash=!0),this.alphaToCoverage===!0&&(n.alphaToCoverage=!0),this.premultipliedAlpha===!0&&(n.premultipliedAlpha=!0),this.forceSinglePass===!0&&(n.forceSinglePass=!0),this.allowOverride===!1&&(n.allowOverride=!1),this.wireframe===!0&&(n.wireframe=!0),this.wireframeLinewidth>1&&(n.wireframeLinewidth=this.wireframeLinewidth),this.wireframeLinecap!=="round"&&(n.wireframeLinecap=this.wireframeLinecap),this.wireframeLinejoin!=="round"&&(n.wireframeLinejoin=this.wireframeLinejoin),this.flatShading===!0&&(n.flatShading=!0),this.visible===!1&&(n.visible=!1),this.toneMapped===!1&&(n.toneMapped=!1),this.fog===!1&&(n.fog=!1),Object.keys(this.userData).length>0&&(n.userData=this.userData);function i(s){const a=[];for(const l in s){const c=s[l];delete c.metadata,a.push(c)}return a}if(t){const s=i(e.textures),a=i(e.images);s.length>0&&(n.textures=s),a.length>0&&(n.images=a)}return n}clone(){return new this.constructor().copy(this)}copy(e){this.name=e.name,this.blending=e.blending,this.side=e.side,this.vertexColors=e.vertexColors,this.opacity=e.opacity,this.transparent=e.transparent,this.blendSrc=e.blendSrc,this.blendDst=e.blendDst,this.blendEquation=e.blendEquation,this.blendSrcAlpha=e.blendSrcAlpha,this.blendDstAlpha=e.blendDstAlpha,this.blendEquationAlpha=e.blendEquationAlpha,this.blendColor.copy(e.blendColor),this.blendAlpha=e.blendAlpha,this.depthFunc=e.depthFunc,this.depthTest=e.depthTest,this.depthWrite=e.depthWrite,this.stencilWriteMask=e.stencilWriteMask,this.stencilFunc=e.stencilFunc,this.stencilRef=e.stencilRef,this.stencilFuncMask=e.stencilFuncMask,this.stencilFail=e.stencilFail,this.stencilZFail=e.stencilZFail,this.stencilZPass=e.stencilZPass,this.stencilWrite=e.stencilWrite;const t=e.clippingPlanes;let n=null;if(t!==null){const i=t.length;n=new Array(i);for(let s=0;s!==i;++s)n[s]=t[s].clone()}return this.clippingPlanes=n,this.clipIntersection=e.clipIntersection,this.clipShadows=e.clipShadows,this.shadowSide=e.shadowSide,this.colorWrite=e.colorWrite,this.precision=e.precision,this.polygonOffset=e.polygonOffset,this.polygonOffsetFactor=e.polygonOffsetFactor,this.polygonOffsetUnits=e.polygonOffsetUnits,this.dithering=e.dithering,this.alphaTest=e.alphaTest,this.alphaHash=e.alphaHash,this.alphaToCoverage=e.alphaToCoverage,this.premultipliedAlpha=e.premultipliedAlpha,this.forceSinglePass=e.forceSinglePass,this.allowOverride=e.allowOverride,this.visible=e.visible,this.toneMapped=e.toneMapped,this.userData=JSON.parse(JSON.stringify(e.userData)),this}dispose(){this.dispatchEvent({type:"dispose"})}set needsUpdate(e){e===!0&&this.version++}}const kn=new R,Ra=new R,lr=new R,ei=new R,Ca=new R,cr=new R,Pa=new R;class ta{constructor(e=new R,t=new R(0,0,-1)){this.origin=e,this.direction=t}set(e,t){return this.origin.copy(e),this.direction.copy(t),this}copy(e){return this.origin.copy(e.origin),this.direction.copy(e.direction),this}at(e,t){return t.copy(this.origin).addScaledVector(this.direction,e)}lookAt(e){return this.direction.copy(e).sub(this.origin).normalize(),this}recast(e){return this.origin.copy(this.at(e,kn)),this}closestPointToPoint(e,t){t.subVectors(e,this.origin);const n=t.dot(this.direction);return n<0?t.copy(this.origin):t.copy(this.origin).addScaledVector(this.direction,n)}distanceToPoint(e){return Math.sqrt(this.distanceSqToPoint(e))}distanceSqToPoint(e){const t=kn.subVectors(e,this.origin).dot(this.direction);return t<0?this.origin.distanceToSquared(e):(kn.copy(this.origin).addScaledVector(this.direction,t),kn.distanceToSquared(e))}distanceSqToSegment(e,t,n,i){Ra.copy(e).add(t).multiplyScalar(.5),lr.copy(t).sub(e).normalize(),ei.copy(this.origin).sub(Ra);const s=e.distanceTo(t)*.5,a=-this.direction.dot(lr),l=ei.dot(this.direction),c=-ei.dot(lr),u=ei.lengthSq(),f=Math.abs(1-a*a);let o,h,d,p;if(f>0)if(o=a*c-l,h=a*l-c,p=s*f,o>=0)if(h>=-p)if(h<=p){const _=1/f;o*=_,h*=_,d=o*(o+a*h+2*l)+h*(a*o+h+2*c)+u}else h=s,o=Math.max(0,-(a*h+l)),d=-o*o+h*(h+2*c)+u;else h=-s,o=Math.max(0,-(a*h+l)),d=-o*o+h*(h+2*c)+u;else h<=-p?(o=Math.max(0,-(-a*s+l)),h=o>0?-s:Math.min(Math.max(-s,-c),s),d=-o*o+h*(h+2*c)+u):h<=p?(o=0,h=Math.min(Math.max(-s,-c),s),d=h*(h+2*c)+u):(o=Math.max(0,-(a*s+l)),h=o>0?s:Math.min(Math.max(-s,-c),s),d=-o*o+h*(h+2*c)+u);else h=a>0?-s:s,o=Math.max(0,-(a*h+l)),d=-o*o+h*(h+2*c)+u;return n&&n.copy(this.origin).addScaledVector(this.direction,o),i&&i.copy(Ra).addScaledVector(lr,h),d}intersectSphere(e,t){kn.subVectors(e.center,this.origin);const n=kn.dot(this.direction),i=kn.dot(kn)-n*n,s=e.radius*e.radius;if(i>s)return null;const a=Math.sqrt(s-i),l=n-a,c=n+a;return c<0?null:l<0?this.at(c,t):this.at(l,t)}intersectsSphere(e){return e.radius<0?!1:this.distanceSqToPoint(e.center)<=e.radius*e.radius}distanceToPlane(e){const t=e.normal.dot(this.direction);if(t===0)return e.distanceToPoint(this.origin)===0?0:null;const n=-(this.origin.dot(e.normal)+e.constant)/t;return n>=0?n:null}intersectPlane(e,t){const n=this.distanceToPlane(e);return n===null?null:this.at(n,t)}intersectsPlane(e){const t=e.distanceToPoint(this.origin);return t===0||e.normal.dot(this.direction)*t<0}intersectBox(e,t){let n,i,s,a,l,c;const u=1/this.direction.x,f=1/this.direction.y,o=1/this.direction.z,h=this.origin;return u>=0?(n=(e.min.x-h.x)*u,i=(e.max.x-h.x)*u):(n=(e.max.x-h.x)*u,i=(e.min.x-h.x)*u),f>=0?(s=(e.min.y-h.y)*f,a=(e.max.y-h.y)*f):(s=(e.max.y-h.y)*f,a=(e.min.y-h.y)*f),n>a||s>i||((s>n||isNaN(n))&&(n=s),(a<i||isNaN(i))&&(i=a),o>=0?(l=(e.min.z-h.z)*o,c=(e.max.z-h.z)*o):(l=(e.max.z-h.z)*o,c=(e.min.z-h.z)*o),n>c||l>i)||((l>n||n!==n)&&(n=l),(c<i||i!==i)&&(i=c),i<0)?null:this.at(n>=0?n:i,t)}intersectsBox(e){return this.intersectBox(e,kn)!==null}intersectTriangle(e,t,n,i,s){Ca.subVectors(t,e),cr.subVectors(n,e),Pa.crossVectors(Ca,cr);let a=this.direction.dot(Pa),l;if(a>0){if(i)return null;l=1}else if(a<0)l=-1,a=-a;else return null;ei.subVectors(this.origin,e);const c=l*this.direction.dot(cr.crossVectors(ei,cr));if(c<0)return null;const u=l*this.direction.dot(Ca.cross(ei));if(u<0||c+u>a)return null;const f=-l*ei.dot(Pa);return f<0?null:this.at(f/a,s)}applyMatrix4(e){return this.origin.applyMatrix4(e),this.direction.transformDirection(e),this}equals(e){return e.origin.equals(this.origin)&&e.direction.equals(this.direction)}clone(){return new this.constructor().copy(this)}}class Ke extends gn{constructor(e){super(),this.isMeshBasicMaterial=!0,this.type="MeshBasicMaterial",this.color=new le(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new qt,this.combine=dl,this.reflectivity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.fog=e.fog,this}}const Rc=new De,fi=new ta,hr=new Ln,Cc=new R,ur=new R,dr=new R,fr=new R,Ia=new R,pr=new R,Pc=new R,mr=new R;class lt extends je{constructor(e=new xt,t=new Ke){super(),this.isMesh=!0,this.type="Mesh",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.count=1,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),e.morphTargetInfluences!==void 0&&(this.morphTargetInfluences=e.morphTargetInfluences.slice()),e.morphTargetDictionary!==void 0&&(this.morphTargetDictionary=Object.assign({},e.morphTargetDictionary)),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}updateMorphTargets(){const t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){const i=t[n[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let s=0,a=i.length;s<a;s++){const l=i[s].name||String(s);this.morphTargetInfluences.push(0),this.morphTargetDictionary[l]=s}}}}getVertexPosition(e,t){const n=this.geometry,i=n.attributes.position,s=n.morphAttributes.position,a=n.morphTargetsRelative;t.fromBufferAttribute(i,e);const l=this.morphTargetInfluences;if(s&&l){pr.set(0,0,0);for(let c=0,u=s.length;c<u;c++){const f=l[c],o=s[c];f!==0&&(Ia.fromBufferAttribute(o,e),a?pr.addScaledVector(Ia,f):pr.addScaledVector(Ia.sub(t),f))}t.add(pr)}return t}raycast(e,t){const n=this.geometry,i=this.material,s=this.matrixWorld;i!==void 0&&(n.boundingSphere===null&&n.computeBoundingSphere(),hr.copy(n.boundingSphere),hr.applyMatrix4(s),fi.copy(e.ray).recast(e.near),!(hr.containsPoint(fi.origin)===!1&&(fi.intersectSphere(hr,Cc)===null||fi.origin.distanceToSquared(Cc)>(e.far-e.near)**2))&&(Rc.copy(s).invert(),fi.copy(e.ray).applyMatrix4(Rc),!(n.boundingBox!==null&&fi.intersectsBox(n.boundingBox)===!1)&&this._computeIntersections(e,t,fi)))}_computeIntersections(e,t,n){let i;const s=this.geometry,a=this.material,l=s.index,c=s.attributes.position,u=s.attributes.uv,f=s.attributes.uv1,o=s.attributes.normal,h=s.groups,d=s.drawRange;if(l!==null)if(Array.isArray(a))for(let p=0,_=h.length;p<_;p++){const g=h[p],m=a[g.materialIndex],x=Math.max(g.start,d.start),M=Math.min(l.count,Math.min(g.start+g.count,d.start+d.count));for(let S=x,E=M;S<E;S+=3){const T=l.getX(S),P=l.getX(S+1),v=l.getX(S+2);i=gr(this,m,e,n,u,f,o,T,P,v),i&&(i.faceIndex=Math.floor(S/3),i.face.materialIndex=g.materialIndex,t.push(i))}}else{const p=Math.max(0,d.start),_=Math.min(l.count,d.start+d.count);for(let g=p,m=_;g<m;g+=3){const x=l.getX(g),M=l.getX(g+1),S=l.getX(g+2);i=gr(this,a,e,n,u,f,o,x,M,S),i&&(i.faceIndex=Math.floor(g/3),t.push(i))}}else if(c!==void 0)if(Array.isArray(a))for(let p=0,_=h.length;p<_;p++){const g=h[p],m=a[g.materialIndex],x=Math.max(g.start,d.start),M=Math.min(c.count,Math.min(g.start+g.count,d.start+d.count));for(let S=x,E=M;S<E;S+=3){const T=S,P=S+1,v=S+2;i=gr(this,m,e,n,u,f,o,T,P,v),i&&(i.faceIndex=Math.floor(S/3),i.face.materialIndex=g.materialIndex,t.push(i))}}else{const p=Math.max(0,d.start),_=Math.min(c.count,d.start+d.count);for(let g=p,m=_;g<m;g+=3){const x=g,M=g+1,S=g+2;i=gr(this,a,e,n,u,f,o,x,M,S),i&&(i.faceIndex=Math.floor(g/3),t.push(i))}}}}function Nf(r,e,t,n,i,s,a,l){let c;if(e.side===Wt?c=n.intersectTriangle(a,s,i,!0,l):c=n.intersectTriangle(i,s,a,e.side===on,l),c===null)return null;mr.copy(l),mr.applyMatrix4(r.matrixWorld);const u=t.ray.origin.distanceTo(mr);return u<t.near||u>t.far?null:{distance:u,point:mr.clone(),object:r}}function gr(r,e,t,n,i,s,a,l,c,u){r.getVertexPosition(l,ur),r.getVertexPosition(c,dr),r.getVertexPosition(u,fr);const f=Nf(r,e,t,n,ur,dr,fr,Pc);if(f){const o=new R;pn.getBarycoord(Pc,ur,dr,fr,o),i&&(f.uv=pn.getInterpolatedAttribute(i,l,c,u,o,new Ee)),s&&(f.uv1=pn.getInterpolatedAttribute(s,l,c,u,o,new Ee)),a&&(f.normal=pn.getInterpolatedAttribute(a,l,c,u,o,new R),f.normal.dot(n.direction)>0&&f.normal.multiplyScalar(-1));const h={a:l,b:c,c:u,normal:new R,materialIndex:0};pn.getNormal(ur,dr,fr,h.normal),f.face=h,f.barycoord=o}return f}const Ic=new R,Lc=new gt,Dc=new gt,Ff=new R,Nc=new De,_r=new R,La=new Ln,Fc=new De,Da=new ta;class Uf extends lt{constructor(e,t){super(e,t),this.isSkinnedMesh=!0,this.type="SkinnedMesh",this.bindMode=lc,this.bindMatrix=new De,this.bindMatrixInverse=new De,this.boundingBox=null,this.boundingSphere=null}computeBoundingBox(){const e=this.geometry;this.boundingBox===null&&(this.boundingBox=new qn),this.boundingBox.makeEmpty();const t=e.getAttribute("position");for(let n=0;n<t.count;n++)this.getVertexPosition(n,_r),this.boundingBox.expandByPoint(_r)}computeBoundingSphere(){const e=this.geometry;this.boundingSphere===null&&(this.boundingSphere=new Ln),this.boundingSphere.makeEmpty();const t=e.getAttribute("position");for(let n=0;n<t.count;n++)this.getVertexPosition(n,_r),this.boundingSphere.expandByPoint(_r)}copy(e,t){return super.copy(e,t),this.bindMode=e.bindMode,this.bindMatrix.copy(e.bindMatrix),this.bindMatrixInverse.copy(e.bindMatrixInverse),this.skeleton=e.skeleton,e.boundingBox!==null&&(this.boundingBox=e.boundingBox.clone()),e.boundingSphere!==null&&(this.boundingSphere=e.boundingSphere.clone()),this}raycast(e,t){const n=this.material,i=this.matrixWorld;n!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),La.copy(this.boundingSphere),La.applyMatrix4(i),e.ray.intersectsSphere(La)!==!1&&(Fc.copy(i).invert(),Da.copy(e.ray).applyMatrix4(Fc),!(this.boundingBox!==null&&Da.intersectsBox(this.boundingBox)===!1)&&this._computeIntersections(e,t,Da)))}getVertexPosition(e,t){return super.getVertexPosition(e,t),this.applyBoneTransform(e,t),t}bind(e,t){this.skeleton=e,t===void 0&&(this.updateMatrixWorld(!0),this.skeleton.calculateInverses(),t=this.matrixWorld),this.bindMatrix.copy(t),this.bindMatrixInverse.copy(t).invert()}pose(){this.skeleton.pose()}normalizeSkinWeights(){const e=new gt,t=this.geometry.attributes.skinWeight;for(let n=0,i=t.count;n<i;n++){e.fromBufferAttribute(t,n);const s=1/e.manhattanLength();s!==1/0?e.multiplyScalar(s):e.set(1,0,0,0),t.setXYZW(n,e.x,e.y,e.z,e.w)}}updateMatrixWorld(e){super.updateMatrixWorld(e),this.bindMode===lc?this.bindMatrixInverse.copy(this.matrixWorld).invert():this.bindMode===Ld?this.bindMatrixInverse.copy(this.bindMatrix).invert():we("SkinnedMesh: Unrecognized bindMode: "+this.bindMode)}applyBoneTransform(e,t){const n=this.skeleton,i=this.geometry;Lc.fromBufferAttribute(i.attributes.skinIndex,e),Dc.fromBufferAttribute(i.attributes.skinWeight,e),Ic.copy(t).applyMatrix4(this.bindMatrix),t.set(0,0,0);for(let s=0;s<4;s++){const a=Dc.getComponent(s);if(a!==0){const l=Lc.getComponent(s);Nc.multiplyMatrices(n.bones[l].matrixWorld,n.boneInverses[l]),t.addScaledVector(Ff.copy(Ic).applyMatrix4(Nc),a)}}return t.applyMatrix4(this.bindMatrixInverse)}}class wu extends je{constructor(){super(),this.isBone=!0,this.type="Bone"}}class $s extends Ct{constructor(e=null,t=1,n=1,i,s,a,l,c,u=At,f=At,o,h){super(null,a,l,c,u,f,i,s,o,h),this.isDataTexture=!0,this.image={data:e,width:t,height:n},this.generateMipmaps=!1,this.flipY=!1,this.unpackAlignment=1}}const Uc=new De,Of=new De;class Ll{constructor(e=[],t=[]){this.uuid=mn(),this.bones=e.slice(0),this.boneInverses=t,this.boneMatrices=null,this.previousBoneMatrices=null,this.boneTexture=null,this.init()}init(){const e=this.bones,t=this.boneInverses;if(this.boneMatrices=new Float32Array(e.length*16),t.length===0)this.calculateInverses();else if(e.length!==t.length){we("Skeleton: Number of inverse bone matrices does not match amount of bones."),this.boneInverses=[];for(let n=0,i=this.bones.length;n<i;n++)this.boneInverses.push(new De)}}calculateInverses(){this.boneInverses.length=0;for(let e=0,t=this.bones.length;e<t;e++){const n=new De;this.bones[e]&&n.copy(this.bones[e].matrixWorld).invert(),this.boneInverses.push(n)}}pose(){for(let e=0,t=this.bones.length;e<t;e++){const n=this.bones[e];n&&n.matrixWorld.copy(this.boneInverses[e]).invert()}for(let e=0,t=this.bones.length;e<t;e++){const n=this.bones[e];n&&(n.parent&&n.parent.isBone?(n.matrix.copy(n.parent.matrixWorld).invert(),n.matrix.multiply(n.matrixWorld)):n.matrix.copy(n.matrixWorld),n.matrix.decompose(n.position,n.quaternion,n.scale))}}update(){const e=this.bones,t=this.boneInverses,n=this.boneMatrices,i=this.boneTexture;for(let s=0,a=e.length;s<a;s++){const l=e[s]?e[s].matrixWorld:Of;Uc.multiplyMatrices(l,t[s]),Uc.toArray(n,s*16)}i!==null&&(i.needsUpdate=!0)}clone(){return new Ll(this.bones,this.boneInverses)}computeBoneTexture(){let e=Math.sqrt(this.bones.length*4);e=Math.ceil(e/4)*4,e=Math.max(e,4);const t=new Float32Array(e*e*4);t.set(this.boneMatrices);const n=new $s(t,e,e,Jt,an);return n.needsUpdate=!0,this.boneMatrices=t,this.boneTexture=n,this}getBoneByName(e){for(let t=0,n=this.bones.length;t<n;t++){const i=this.bones[t];if(i.name===e)return i}}dispose(){this.boneTexture!==null&&(this.boneTexture.dispose(),this.boneTexture=null)}fromJSON(e,t){this.uuid=e.uuid;for(let n=0,i=e.bones.length;n<i;n++){const s=e.bones[n];let a=t[s];a===void 0&&(we("Skeleton: No bone found with UUID:",s),a=new wu),this.bones.push(a),this.boneInverses.push(new De().fromArray(e.boneInverses[n]))}return this.init(),this}toJSON(){const e={metadata:{version:4.7,type:"Skeleton",generator:"Skeleton.toJSON"},bones:[],boneInverses:[]};e.uuid=this.uuid;const t=this.bones,n=this.boneInverses;for(let i=0,s=t.length;i<s;i++){const a=t[i];e.bones.push(a.uuid);const l=n[i];e.boneInverses.push(l.toArray())}return e}}class Jo extends mt{constructor(e,t,n,i=1){super(e,t,n),this.isInstancedBufferAttribute=!0,this.meshPerAttribute=i}copy(e){return super.copy(e),this.meshPerAttribute=e.meshPerAttribute,this}toJSON(){const e=super.toJSON();return e.meshPerAttribute=this.meshPerAttribute,e.isInstancedBufferAttribute=!0,e}}const Oi=new De,Oc=new De,xr=[],Bc=new qn,Bf=new De,bs=new lt,ws=new Ln;class _n extends lt{constructor(e,t,n){super(e,t),this.isInstancedMesh=!0,this.instanceMatrix=new Jo(new Float32Array(n*16),16),this.previousInstanceMatrix=null,this.instanceColor=null,this.morphTexture=null,this.count=n,this.boundingBox=null,this.boundingSphere=null;for(let i=0;i<n;i++)this.setMatrixAt(i,Bf)}computeBoundingBox(){const e=this.geometry,t=this.count;this.boundingBox===null&&(this.boundingBox=new qn),e.boundingBox===null&&e.computeBoundingBox(),this.boundingBox.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,Oi),Bc.copy(e.boundingBox).applyMatrix4(Oi),this.boundingBox.union(Bc)}computeBoundingSphere(){const e=this.geometry,t=this.count;this.boundingSphere===null&&(this.boundingSphere=new Ln),e.boundingSphere===null&&e.computeBoundingSphere(),this.boundingSphere.makeEmpty();for(let n=0;n<t;n++)this.getMatrixAt(n,Oi),ws.copy(e.boundingSphere).applyMatrix4(Oi),this.boundingSphere.union(ws)}copy(e,t){return super.copy(e,t),this.instanceMatrix.copy(e.instanceMatrix),e.previousInstanceMatrix!==null&&(this.previousInstanceMatrix=e.previousInstanceMatrix.clone()),e.morphTexture!==null&&(this.morphTexture=e.morphTexture.clone()),e.instanceColor!==null&&(this.instanceColor=e.instanceColor.clone()),this.count=e.count,e.boundingBox!==null&&(this.boundingBox=e.boundingBox.clone()),e.boundingSphere!==null&&(this.boundingSphere=e.boundingSphere.clone()),this}getColorAt(e,t){t.fromArray(this.instanceColor.array,e*3)}getMatrixAt(e,t){t.fromArray(this.instanceMatrix.array,e*16)}getMorphAt(e,t){const n=t.morphTargetInfluences,i=this.morphTexture.source.data.data,s=n.length+1,a=e*s+1;for(let l=0;l<n.length;l++)n[l]=i[a+l]}raycast(e,t){const n=this.matrixWorld,i=this.count;if(bs.geometry=this.geometry,bs.material=this.material,bs.material!==void 0&&(this.boundingSphere===null&&this.computeBoundingSphere(),ws.copy(this.boundingSphere),ws.applyMatrix4(n),e.ray.intersectsSphere(ws)!==!1))for(let s=0;s<i;s++){this.getMatrixAt(s,Oi),Oc.multiplyMatrices(n,Oi),bs.matrixWorld=Oc,bs.raycast(e,xr);for(let a=0,l=xr.length;a<l;a++){const c=xr[a];c.instanceId=s,c.object=this,t.push(c)}xr.length=0}}setColorAt(e,t){this.instanceColor===null&&(this.instanceColor=new Jo(new Float32Array(this.instanceMatrix.count*3).fill(1),3)),t.toArray(this.instanceColor.array,e*3)}setMatrixAt(e,t){t.toArray(this.instanceMatrix.array,e*16)}setMorphAt(e,t){const n=t.morphTargetInfluences,i=n.length+1;this.morphTexture===null&&(this.morphTexture=new $s(new Float32Array(i*this.count),i,this.count,ea,an));const s=this.morphTexture.source.data.data;let a=0;for(let u=0;u<n.length;u++)a+=n[u];const l=this.geometry.morphTargetsRelative?1:1-a,c=i*e;s[c]=l,s.set(n,c+1)}updateMorphTargets(){}dispose(){this.dispatchEvent({type:"dispose"}),this.morphTexture!==null&&(this.morphTexture.dispose(),this.morphTexture=null)}}const Na=new R,kf=new R,zf=new Oe;class vi{constructor(e=new R(1,0,0),t=0){this.isPlane=!0,this.normal=e,this.constant=t}set(e,t){return this.normal.copy(e),this.constant=t,this}setComponents(e,t,n,i){return this.normal.set(e,t,n),this.constant=i,this}setFromNormalAndCoplanarPoint(e,t){return this.normal.copy(e),this.constant=-t.dot(this.normal),this}setFromCoplanarPoints(e,t,n){const i=Na.subVectors(n,t).cross(kf.subVectors(e,t)).normalize();return this.setFromNormalAndCoplanarPoint(i,e),this}copy(e){return this.normal.copy(e.normal),this.constant=e.constant,this}normalize(){const e=1/this.normal.length();return this.normal.multiplyScalar(e),this.constant*=e,this}negate(){return this.constant*=-1,this.normal.negate(),this}distanceToPoint(e){return this.normal.dot(e)+this.constant}distanceToSphere(e){return this.distanceToPoint(e.center)-e.radius}projectPoint(e,t){return t.copy(e).addScaledVector(this.normal,-this.distanceToPoint(e))}intersectLine(e,t){const n=e.delta(Na),i=this.normal.dot(n);if(i===0)return this.distanceToPoint(e.start)===0?t.copy(e.start):null;const s=-(e.start.dot(this.normal)+this.constant)/i;return s<0||s>1?null:t.copy(e.start).addScaledVector(n,s)}intersectsLine(e){const t=this.distanceToPoint(e.start),n=this.distanceToPoint(e.end);return t<0&&n>0||n<0&&t>0}intersectsBox(e){return e.intersectsPlane(this)}intersectsSphere(e){return e.intersectsPlane(this)}coplanarPoint(e){return e.copy(this.normal).multiplyScalar(-this.constant)}applyMatrix4(e,t){const n=t||zf.getNormalMatrix(e),i=this.coplanarPoint(Na).applyMatrix4(e),s=this.normal.applyMatrix3(n).normalize();return this.constant=-i.dot(s),this}translate(e){return this.constant-=e.dot(this.normal),this}equals(e){return e.normal.equals(this.normal)&&e.constant===this.constant}clone(){return new this.constructor().copy(this)}}const pi=new Ln,Gf=new Ee(.5,.5),vr=new R;class Dl{constructor(e=new vi,t=new vi,n=new vi,i=new vi,s=new vi,a=new vi){this.planes=[e,t,n,i,s,a]}set(e,t,n,i,s,a){const l=this.planes;return l[0].copy(e),l[1].copy(t),l[2].copy(n),l[3].copy(i),l[4].copy(s),l[5].copy(a),this}copy(e){const t=this.planes;for(let n=0;n<6;n++)t[n].copy(e.planes[n]);return this}setFromProjectionMatrix(e,t=En,n=!1){const i=this.planes,s=e.elements,a=s[0],l=s[1],c=s[2],u=s[3],f=s[4],o=s[5],h=s[6],d=s[7],p=s[8],_=s[9],g=s[10],m=s[11],x=s[12],M=s[13],S=s[14],E=s[15];if(i[0].setComponents(u-a,d-f,m-p,E-x).normalize(),i[1].setComponents(u+a,d+f,m+p,E+x).normalize(),i[2].setComponents(u+l,d+o,m+_,E+M).normalize(),i[3].setComponents(u-l,d-o,m-_,E-M).normalize(),n)i[4].setComponents(c,h,g,S).normalize(),i[5].setComponents(u-c,d-h,m-g,E-S).normalize();else if(i[4].setComponents(u-c,d-h,m-g,E-S).normalize(),t===En)i[5].setComponents(u+c,d+h,m+g,E+S).normalize();else if(t===qs)i[5].setComponents(c,h,g,S).normalize();else throw new Error("THREE.Frustum.setFromProjectionMatrix(): Invalid coordinate system: "+t);return this}intersectsObject(e){if(e.boundingSphere!==void 0)e.boundingSphere===null&&e.computeBoundingSphere(),pi.copy(e.boundingSphere).applyMatrix4(e.matrixWorld);else{const t=e.geometry;t.boundingSphere===null&&t.computeBoundingSphere(),pi.copy(t.boundingSphere).applyMatrix4(e.matrixWorld)}return this.intersectsSphere(pi)}intersectsSprite(e){pi.center.set(0,0,0);const t=Gf.distanceTo(e.center);return pi.radius=.7071067811865476+t,pi.applyMatrix4(e.matrixWorld),this.intersectsSphere(pi)}intersectsSphere(e){const t=this.planes,n=e.center,i=-e.radius;for(let s=0;s<6;s++)if(t[s].distanceToPoint(n)<i)return!1;return!0}intersectsBox(e){const t=this.planes;for(let n=0;n<6;n++){const i=t[n];if(vr.x=i.normal.x>0?e.max.x:e.min.x,vr.y=i.normal.y>0?e.max.y:e.min.y,vr.z=i.normal.z>0?e.max.z:e.min.z,i.distanceToPoint(vr)<0)return!1}return!0}containsPoint(e){const t=this.planes;for(let n=0;n<6;n++)if(t[n].distanceToPoint(e)<0)return!1;return!0}clone(){return new this.constructor().copy(this)}}class Tu extends gn{constructor(e){super(),this.isLineBasicMaterial=!0,this.type="LineBasicMaterial",this.color=new le(16777215),this.map=null,this.linewidth=1,this.linecap="round",this.linejoin="round",this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.linewidth=e.linewidth,this.linecap=e.linecap,this.linejoin=e.linejoin,this.fog=e.fog,this}}const Kr=new R,jr=new R,kc=new De,Ts=new ta,yr=new Ln,Fa=new R,zc=new R;class Nl extends je{constructor(e=new xt,t=new Tu){super(),this.isLine=!0,this.type="Line",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}computeLineDistances(){const e=this.geometry;if(e.index===null){const t=e.attributes.position,n=[0];for(let i=1,s=t.count;i<s;i++)Kr.fromBufferAttribute(t,i-1),jr.fromBufferAttribute(t,i),n[i]=n[i-1],n[i]+=Kr.distanceTo(jr);e.setAttribute("lineDistance",new st(n,1))}else we("Line.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}raycast(e,t){const n=this.geometry,i=this.matrixWorld,s=e.params.Line.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),yr.copy(n.boundingSphere),yr.applyMatrix4(i),yr.radius+=s,e.ray.intersectsSphere(yr)===!1)return;kc.copy(i).invert(),Ts.copy(e.ray).applyMatrix4(kc);const l=s/((this.scale.x+this.scale.y+this.scale.z)/3),c=l*l,u=this.isLineSegments?2:1,f=n.index,h=n.attributes.position;if(f!==null){const d=Math.max(0,a.start),p=Math.min(f.count,a.start+a.count);for(let _=d,g=p-1;_<g;_+=u){const m=f.getX(_),x=f.getX(_+1),M=Mr(this,e,Ts,c,m,x,_);M&&t.push(M)}if(this.isLineLoop){const _=f.getX(p-1),g=f.getX(d),m=Mr(this,e,Ts,c,_,g,p-1);m&&t.push(m)}}else{const d=Math.max(0,a.start),p=Math.min(h.count,a.start+a.count);for(let _=d,g=p-1;_<g;_+=u){const m=Mr(this,e,Ts,c,_,_+1,_);m&&t.push(m)}if(this.isLineLoop){const _=Mr(this,e,Ts,c,p-1,d,p-1);_&&t.push(_)}}}updateMorphTargets(){const t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){const i=t[n[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let s=0,a=i.length;s<a;s++){const l=i[s].name||String(s);this.morphTargetInfluences.push(0),this.morphTargetDictionary[l]=s}}}}}function Mr(r,e,t,n,i,s,a){const l=r.geometry.attributes.position;if(Kr.fromBufferAttribute(l,i),jr.fromBufferAttribute(l,s),t.distanceSqToSegment(Kr,jr,Fa,zc)>n)return;Fa.applyMatrix4(r.matrixWorld);const u=e.ray.origin.distanceTo(Fa);if(!(u<e.near||u>e.far))return{distance:u,point:zc.clone().applyMatrix4(r.matrixWorld),index:a,face:null,faceIndex:null,barycoord:null,object:r}}const Gc=new R,Vc=new R;class Vf extends Nl{constructor(e,t){super(e,t),this.isLineSegments=!0,this.type="LineSegments"}computeLineDistances(){const e=this.geometry;if(e.index===null){const t=e.attributes.position,n=[];for(let i=0,s=t.count;i<s;i+=2)Gc.fromBufferAttribute(t,i),Vc.fromBufferAttribute(t,i+1),n[i]=i===0?0:n[i-1],n[i+1]=n[i]+Gc.distanceTo(Vc);e.setAttribute("lineDistance",new st(n,1))}else we("LineSegments.computeLineDistances(): Computation only possible with non-indexed BufferGeometry.");return this}}class Hf extends Nl{constructor(e,t){super(e,t),this.isLineLoop=!0,this.type="LineLoop"}}class Eu extends gn{constructor(e){super(),this.isPointsMaterial=!0,this.type="PointsMaterial",this.color=new le(16777215),this.map=null,this.alphaMap=null,this.size=1,this.sizeAttenuation=!0,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.alphaMap=e.alphaMap,this.size=e.size,this.sizeAttenuation=e.sizeAttenuation,this.fog=e.fog,this}}const Hc=new De,el=new ta,Sr=new Ln,br=new R;class Wf extends je{constructor(e=new xt,t=new Eu){super(),this.isPoints=!0,this.type="Points",this.geometry=e,this.material=t,this.morphTargetDictionary=void 0,this.morphTargetInfluences=void 0,this.updateMorphTargets()}copy(e,t){return super.copy(e,t),this.material=Array.isArray(e.material)?e.material.slice():e.material,this.geometry=e.geometry,this}raycast(e,t){const n=this.geometry,i=this.matrixWorld,s=e.params.Points.threshold,a=n.drawRange;if(n.boundingSphere===null&&n.computeBoundingSphere(),Sr.copy(n.boundingSphere),Sr.applyMatrix4(i),Sr.radius+=s,e.ray.intersectsSphere(Sr)===!1)return;Hc.copy(i).invert(),el.copy(e.ray).applyMatrix4(Hc);const l=s/((this.scale.x+this.scale.y+this.scale.z)/3),c=l*l,u=n.index,o=n.attributes.position;if(u!==null){const h=Math.max(0,a.start),d=Math.min(u.count,a.start+a.count);for(let p=h,_=d;p<_;p++){const g=u.getX(p);br.fromBufferAttribute(o,g),Wc(br,g,c,i,e,t,this)}}else{const h=Math.max(0,a.start),d=Math.min(o.count,a.start+a.count);for(let p=h,_=d;p<_;p++)br.fromBufferAttribute(o,p),Wc(br,p,c,i,e,t,this)}}updateMorphTargets(){const t=this.geometry.morphAttributes,n=Object.keys(t);if(n.length>0){const i=t[n[0]];if(i!==void 0){this.morphTargetInfluences=[],this.morphTargetDictionary={};for(let s=0,a=i.length;s<a;s++){const l=i[s].name||String(s);this.morphTargetInfluences.push(0),this.morphTargetDictionary[l]=s}}}}}function Wc(r,e,t,n,i,s,a){const l=el.distanceSqToPoint(r);if(l<t){const c=new R;el.closestPointToPoint(r,c),c.applyMatrix4(n);const u=i.ray.origin.distanceTo(c);if(u<i.near||u>i.far)return;s.push({distance:u,distanceToRay:Math.sqrt(l),point:c,index:e,face:null,faceIndex:null,barycoord:null,object:a})}}class Au extends Ct{constructor(e=[],t=bi,n,i,s,a,l,c,u,f){super(e,t,n,i,s,a,l,c,u,f),this.isCubeTexture=!0,this.flipY=!1}get images(){return this.image}set images(e){this.image=e}}class Fl extends Ct{constructor(e,t,n,i,s,a,l,c,u){super(e,t,n,i,s,a,l,c,u),this.isCanvasTexture=!0,this.needsUpdate=!0}}class Ks extends Ct{constructor(e,t,n=Pn,i,s,a,l=At,c=At,u,f=Xn,o=1){if(f!==Xn&&f!==Si)throw new Error("DepthTexture format must be either THREE.DepthFormat or THREE.DepthStencilFormat");const h={width:e,height:t,depth:o};super(h,i,s,a,l,c,f,n,u),this.isDepthTexture=!0,this.flipY=!1,this.generateMipmaps=!1,this.compareFunction=null}copy(e){return super.copy(e),this.source=new Cl(Object.assign({},e.image)),this.compareFunction=e.compareFunction,this}toJSON(e){const t=super.toJSON(e);return this.compareFunction!==null&&(t.compareFunction=this.compareFunction),t}}class Xf extends Ks{constructor(e,t=Pn,n=bi,i,s,a=At,l=At,c,u=Xn){const f={width:e,height:e,depth:1},o=[f,f,f,f,f,f];super(e,e,t,n,i,s,a,l,c,u),this.image=o,this.isCubeDepthTexture=!0,this.isCubeTexture=!0}get images(){return this.image}set images(e){this.image=e}}class Ru extends Ct{constructor(e=null){super(),this.sourceTexture=e,this.isExternalTexture=!0}copy(e){return super.copy(e),this.sourceTexture=e.sourceTexture,this}}class Cn extends xt{constructor(e=1,t=1,n=1,i=1,s=1,a=1){super(),this.type="BoxGeometry",this.parameters={width:e,height:t,depth:n,widthSegments:i,heightSegments:s,depthSegments:a};const l=this;i=Math.floor(i),s=Math.floor(s),a=Math.floor(a);const c=[],u=[],f=[],o=[];let h=0,d=0;p("z","y","x",-1,-1,n,t,e,a,s,0),p("z","y","x",1,-1,n,t,-e,a,s,1),p("x","z","y",1,1,e,n,t,i,a,2),p("x","z","y",1,-1,e,n,-t,i,a,3),p("x","y","z",1,-1,e,t,n,i,s,4),p("x","y","z",-1,-1,e,t,-n,i,s,5),this.setIndex(c),this.setAttribute("position",new st(u,3)),this.setAttribute("normal",new st(f,3)),this.setAttribute("uv",new st(o,2));function p(_,g,m,x,M,S,E,T,P,v,b){const U=S/P,C=E/v,D=S/2,O=E/2,B=T/2,G=P+1,k=v+1;let V=0,Z=0;const j=new R;for(let ae=0;ae<k;ae++){const ce=ae*C-O;for(let de=0;de<G;de++){const Ne=de*U-D;j[_]=Ne*x,j[g]=ce*M,j[m]=B,u.push(j.x,j.y,j.z),j[_]=0,j[g]=0,j[m]=T>0?1:-1,f.push(j.x,j.y,j.z),o.push(de/P),o.push(1-ae/v),V+=1}}for(let ae=0;ae<v;ae++)for(let ce=0;ce<P;ce++){const de=h+ce+G*ae,Ne=h+ce+G*(ae+1),qe=h+(ce+1)+G*(ae+1),Ze=h+(ce+1)+G*ae;c.push(de,Ne,Ze),c.push(Ne,qe,Ze),Z+=6}l.addGroup(d,Z,b),d+=Z,h+=V}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Cn(e.width,e.height,e.depth,e.widthSegments,e.heightSegments,e.depthSegments)}}class js extends xt{constructor(e=1,t=32,n=0,i=Math.PI*2){super(),this.type="CircleGeometry",this.parameters={radius:e,segments:t,thetaStart:n,thetaLength:i},t=Math.max(3,t);const s=[],a=[],l=[],c=[],u=new R,f=new Ee;a.push(0,0,0),l.push(0,0,1),c.push(.5,.5);for(let o=0,h=3;o<=t;o++,h+=3){const d=n+o/t*i;u.x=e*Math.cos(d),u.y=e*Math.sin(d),a.push(u.x,u.y,u.z),l.push(0,0,1),f.x=(a[h]/e+1)/2,f.y=(a[h+1]/e+1)/2,c.push(f.x,f.y)}for(let o=1;o<=t;o++)s.push(o,o+1,0);this.setIndex(s),this.setAttribute("position",new st(a,3)),this.setAttribute("normal",new st(l,3)),this.setAttribute("uv",new st(c,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new js(e.radius,e.segments,e.thetaStart,e.thetaLength)}}class ds extends xt{constructor(e=1,t=1,n=1,i=32,s=1,a=!1,l=0,c=Math.PI*2){super(),this.type="CylinderGeometry",this.parameters={radiusTop:e,radiusBottom:t,height:n,radialSegments:i,heightSegments:s,openEnded:a,thetaStart:l,thetaLength:c};const u=this;i=Math.floor(i),s=Math.floor(s);const f=[],o=[],h=[],d=[];let p=0;const _=[],g=n/2;let m=0;x(),a===!1&&(e>0&&M(!0),t>0&&M(!1)),this.setIndex(f),this.setAttribute("position",new st(o,3)),this.setAttribute("normal",new st(h,3)),this.setAttribute("uv",new st(d,2));function x(){const S=new R,E=new R;let T=0;const P=(t-e)/n;for(let v=0;v<=s;v++){const b=[],U=v/s,C=U*(t-e)+e;for(let D=0;D<=i;D++){const O=D/i,B=O*c+l,G=Math.sin(B),k=Math.cos(B);E.x=C*G,E.y=-U*n+g,E.z=C*k,o.push(E.x,E.y,E.z),S.set(G,P,k).normalize(),h.push(S.x,S.y,S.z),d.push(O,1-U),b.push(p++)}_.push(b)}for(let v=0;v<i;v++)for(let b=0;b<s;b++){const U=_[b][v],C=_[b+1][v],D=_[b+1][v+1],O=_[b][v+1];(e>0||b!==0)&&(f.push(U,C,O),T+=3),(t>0||b!==s-1)&&(f.push(C,D,O),T+=3)}u.addGroup(m,T,0),m+=T}function M(S){const E=p,T=new Ee,P=new R;let v=0;const b=S===!0?e:t,U=S===!0?1:-1;for(let D=1;D<=i;D++)o.push(0,g*U,0),h.push(0,U,0),d.push(.5,.5),p++;const C=p;for(let D=0;D<=i;D++){const B=D/i*c+l,G=Math.cos(B),k=Math.sin(B);P.x=b*k,P.y=g*U,P.z=b*G,o.push(P.x,P.y,P.z),h.push(0,U,0),T.x=G*.5+.5,T.y=k*.5*U+.5,d.push(T.x,T.y),p++}for(let D=0;D<i;D++){const O=E+D,B=C+D;S===!0?f.push(B,B+1,O):f.push(B+1,B,O),v+=3}u.addGroup(m,v,S===!0?1:2),m+=v}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new ds(e.radiusTop,e.radiusBottom,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}}class Ul extends ds{constructor(e=1,t=1,n=32,i=1,s=!1,a=0,l=Math.PI*2){super(0,e,t,n,i,s,a,l),this.type="ConeGeometry",this.parameters={radius:e,height:t,radialSegments:n,heightSegments:i,openEnded:s,thetaStart:a,thetaLength:l}}static fromJSON(e){return new Ul(e.radius,e.height,e.radialSegments,e.heightSegments,e.openEnded,e.thetaStart,e.thetaLength)}}class na extends xt{constructor(e=[],t=[],n=1,i=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:e,indices:t,radius:n,detail:i};const s=[],a=[];l(i),u(n),f(),this.setAttribute("position",new st(s,3)),this.setAttribute("normal",new st(s.slice(),3)),this.setAttribute("uv",new st(a,2)),i===0?this.computeVertexNormals():this.normalizeNormals();function l(x){const M=new R,S=new R,E=new R;for(let T=0;T<t.length;T+=3)d(t[T+0],M),d(t[T+1],S),d(t[T+2],E),c(M,S,E,x)}function c(x,M,S,E){const T=E+1,P=[];for(let v=0;v<=T;v++){P[v]=[];const b=x.clone().lerp(S,v/T),U=M.clone().lerp(S,v/T),C=T-v;for(let D=0;D<=C;D++)D===0&&v===T?P[v][D]=b:P[v][D]=b.clone().lerp(U,D/C)}for(let v=0;v<T;v++)for(let b=0;b<2*(T-v)-1;b++){const U=Math.floor(b/2);b%2===0?(h(P[v][U+1]),h(P[v+1][U]),h(P[v][U])):(h(P[v][U+1]),h(P[v+1][U+1]),h(P[v+1][U]))}}function u(x){const M=new R;for(let S=0;S<s.length;S+=3)M.x=s[S+0],M.y=s[S+1],M.z=s[S+2],M.normalize().multiplyScalar(x),s[S+0]=M.x,s[S+1]=M.y,s[S+2]=M.z}function f(){const x=new R;for(let M=0;M<s.length;M+=3){x.x=s[M+0],x.y=s[M+1],x.z=s[M+2];const S=g(x)/2/Math.PI+.5,E=m(x)/Math.PI+.5;a.push(S,1-E)}p(),o()}function o(){for(let x=0;x<a.length;x+=6){const M=a[x+0],S=a[x+2],E=a[x+4],T=Math.max(M,S,E),P=Math.min(M,S,E);T>.9&&P<.1&&(M<.2&&(a[x+0]+=1),S<.2&&(a[x+2]+=1),E<.2&&(a[x+4]+=1))}}function h(x){s.push(x.x,x.y,x.z)}function d(x,M){const S=x*3;M.x=e[S+0],M.y=e[S+1],M.z=e[S+2]}function p(){const x=new R,M=new R,S=new R,E=new R,T=new Ee,P=new Ee,v=new Ee;for(let b=0,U=0;b<s.length;b+=9,U+=6){x.set(s[b+0],s[b+1],s[b+2]),M.set(s[b+3],s[b+4],s[b+5]),S.set(s[b+6],s[b+7],s[b+8]),T.set(a[U+0],a[U+1]),P.set(a[U+2],a[U+3]),v.set(a[U+4],a[U+5]),E.copy(x).add(M).add(S).divideScalar(3);const C=g(E);_(T,U+0,x,C),_(P,U+2,M,C),_(v,U+4,S,C)}}function _(x,M,S,E){E<0&&x.x===1&&(a[M]=x.x-1),S.x===0&&S.z===0&&(a[M]=E/2/Math.PI+.5)}function g(x){return Math.atan2(x.z,-x.x)}function m(x){return Math.atan2(-x.y,Math.sqrt(x.x*x.x+x.z*x.z))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new na(e.vertices,e.indices,e.radius,e.detail)}}class Zr extends na{constructor(e=1,t=0){const n=(1+Math.sqrt(5))/2,i=[-1,n,0,1,n,0,-1,-n,0,1,-n,0,0,-1,n,0,1,n,0,-1,-n,0,1,-n,n,0,-1,n,0,1,-n,0,-1,-n,0,1],s=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(i,s,e,t),this.type="IcosahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new Zr(e.radius,e.detail)}}class Ol extends na{constructor(e=1,t=0){const n=[1,0,0,-1,0,0,0,1,0,0,-1,0,0,0,1,0,0,-1],i=[0,2,4,0,4,3,0,3,5,0,5,2,1,2,5,1,5,3,1,3,4,1,4,2];super(n,i,e,t),this.type="OctahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new Ol(e.radius,e.detail)}}class Yn extends xt{constructor(e=1,t=1,n=1,i=1){super(),this.type="PlaneGeometry",this.parameters={width:e,height:t,widthSegments:n,heightSegments:i};const s=e/2,a=t/2,l=Math.floor(n),c=Math.floor(i),u=l+1,f=c+1,o=e/l,h=t/c,d=[],p=[],_=[],g=[];for(let m=0;m<f;m++){const x=m*h-a;for(let M=0;M<u;M++){const S=M*o-s;p.push(S,-x,0),_.push(0,0,1),g.push(M/l),g.push(1-m/c)}}for(let m=0;m<c;m++)for(let x=0;x<l;x++){const M=x+u*m,S=x+u*(m+1),E=x+1+u*(m+1),T=x+1+u*m;d.push(M,S,T),d.push(S,E,T)}this.setIndex(d),this.setAttribute("position",new st(p,3)),this.setAttribute("normal",new st(_,3)),this.setAttribute("uv",new st(g,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Yn(e.width,e.height,e.widthSegments,e.heightSegments)}}class Bl extends xt{constructor(e=.5,t=1,n=32,i=1,s=0,a=Math.PI*2){super(),this.type="RingGeometry",this.parameters={innerRadius:e,outerRadius:t,thetaSegments:n,phiSegments:i,thetaStart:s,thetaLength:a},n=Math.max(3,n),i=Math.max(1,i);const l=[],c=[],u=[],f=[];let o=e;const h=(t-e)/i,d=new R,p=new Ee;for(let _=0;_<=i;_++){for(let g=0;g<=n;g++){const m=s+g/n*a;d.x=o*Math.cos(m),d.y=o*Math.sin(m),c.push(d.x,d.y,d.z),u.push(0,0,1),p.x=(d.x/t+1)/2,p.y=(d.y/t+1)/2,f.push(p.x,p.y)}o+=h}for(let _=0;_<i;_++){const g=_*(n+1);for(let m=0;m<n;m++){const x=m+g,M=x,S=x+n+1,E=x+n+2,T=x+1;l.push(M,S,T),l.push(S,E,T)}}this.setIndex(l),this.setAttribute("position",new st(c,3)),this.setAttribute("normal",new st(u,3)),this.setAttribute("uv",new st(f,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new Bl(e.innerRadius,e.outerRadius,e.thetaSegments,e.phiSegments,e.thetaStart,e.thetaLength)}}class rs extends xt{constructor(e=1,t=32,n=16,i=0,s=Math.PI*2,a=0,l=Math.PI){super(),this.type="SphereGeometry",this.parameters={radius:e,widthSegments:t,heightSegments:n,phiStart:i,phiLength:s,thetaStart:a,thetaLength:l},t=Math.max(3,Math.floor(t)),n=Math.max(2,Math.floor(n));const c=Math.min(a+l,Math.PI);let u=0;const f=[],o=new R,h=new R,d=[],p=[],_=[],g=[];for(let m=0;m<=n;m++){const x=[],M=m/n;let S=0;m===0&&a===0?S=.5/t:m===n&&c===Math.PI&&(S=-.5/t);for(let E=0;E<=t;E++){const T=E/t;o.x=-e*Math.cos(i+T*s)*Math.sin(a+M*l),o.y=e*Math.cos(a+M*l),o.z=e*Math.sin(i+T*s)*Math.sin(a+M*l),p.push(o.x,o.y,o.z),h.copy(o).normalize(),_.push(h.x,h.y,h.z),g.push(T+S,1-M),x.push(u++)}f.push(x)}for(let m=0;m<n;m++)for(let x=0;x<t;x++){const M=f[m][x+1],S=f[m][x],E=f[m+1][x],T=f[m+1][x+1];(m!==0||a>0)&&d.push(M,S,T),(m!==n-1||c<Math.PI)&&d.push(S,E,T)}this.setIndex(d),this.setAttribute("position",new st(p,3)),this.setAttribute("normal",new st(_,3)),this.setAttribute("uv",new st(g,2))}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new rs(e.radius,e.widthSegments,e.heightSegments,e.phiStart,e.phiLength,e.thetaStart,e.thetaLength)}}function as(r){const e={};for(const t in r){e[t]={};for(const n in r[t]){const i=r[t][n];i&&(i.isColor||i.isMatrix3||i.isMatrix4||i.isVector2||i.isVector3||i.isVector4||i.isTexture||i.isQuaternion)?i.isRenderTargetTexture?(we("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][n]=null):e[t][n]=i.clone():Array.isArray(i)?e[t][n]=i.slice():e[t][n]=i}}return e}function Vt(r){const e={};for(let t=0;t<r.length;t++){const n=as(r[t]);for(const i in n)e[i]=n[i]}return e}function qf(r){const e=[];for(let t=0;t<r.length;t++)e.push(r[t].clone());return e}function Cu(r){const e=r.getRenderTarget();return e===null?r.outputColorSpace:e.isXRRenderTarget===!0?e.texture.colorSpace:We.workingColorSpace}const Zs={clone:as,merge:Vt};var Yf=`void main() {
	gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
}`,$f=`void main() {
	gl_FragColor = vec4( 1.0, 0.0, 0.0, 1.0 );
}`;class Rt extends gn{constructor(e){super(),this.isShaderMaterial=!0,this.type="ShaderMaterial",this.defines={},this.uniforms={},this.uniformsGroups=[],this.vertexShader=Yf,this.fragmentShader=$f,this.linewidth=1,this.wireframe=!1,this.wireframeLinewidth=1,this.fog=!1,this.lights=!1,this.clipping=!1,this.forceSinglePass=!0,this.extensions={clipCullDistance:!1,multiDraw:!1},this.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv1:[0,0]},this.index0AttributeName=void 0,this.uniformsNeedUpdate=!1,this.glslVersion=null,e!==void 0&&this.setValues(e)}copy(e){return super.copy(e),this.fragmentShader=e.fragmentShader,this.vertexShader=e.vertexShader,this.uniforms=as(e.uniforms),this.uniformsGroups=qf(e.uniformsGroups),this.defines=Object.assign({},e.defines),this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.fog=e.fog,this.lights=e.lights,this.clipping=e.clipping,this.extensions=Object.assign({},e.extensions),this.glslVersion=e.glslVersion,this.defaultAttributeValues=Object.assign({},e.defaultAttributeValues),this.index0AttributeName=e.index0AttributeName,this.uniformsNeedUpdate=e.uniformsNeedUpdate,this}toJSON(e){const t=super.toJSON(e);t.glslVersion=this.glslVersion,t.uniforms={};for(const i in this.uniforms){const a=this.uniforms[i].value;a&&a.isTexture?t.uniforms[i]={type:"t",value:a.toJSON(e).uuid}:a&&a.isColor?t.uniforms[i]={type:"c",value:a.getHex()}:a&&a.isVector2?t.uniforms[i]={type:"v2",value:a.toArray()}:a&&a.isVector3?t.uniforms[i]={type:"v3",value:a.toArray()}:a&&a.isVector4?t.uniforms[i]={type:"v4",value:a.toArray()}:a&&a.isMatrix3?t.uniforms[i]={type:"m3",value:a.toArray()}:a&&a.isMatrix4?t.uniforms[i]={type:"m4",value:a.toArray()}:t.uniforms[i]={value:a}}Object.keys(this.defines).length>0&&(t.defines=this.defines),t.vertexShader=this.vertexShader,t.fragmentShader=this.fragmentShader,t.lights=this.lights,t.clipping=this.clipping;const n={};for(const i in this.extensions)this.extensions[i]===!0&&(n[i]=!0);return Object.keys(n).length>0&&(t.extensions=n),t}}class Pu extends Rt{constructor(e){super(e),this.isRawShaderMaterial=!0,this.type="RawShaderMaterial"}}class kl extends gn{constructor(e){super(),this.isMeshStandardMaterial=!0,this.type="MeshStandardMaterial",this.defines={STANDARD:""},this.color=new le(16777215),this.roughness=1,this.metalness=0,this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new le(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Tl,this.normalScale=new Ee(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.roughnessMap=null,this.metalnessMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new qt,this.envMapIntensity=1,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.defines={STANDARD:""},this.color.copy(e.color),this.roughness=e.roughness,this.metalness=e.metalness,this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.roughnessMap=e.roughnessMap,this.metalnessMap=e.metalnessMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.envMapIntensity=e.envMapIntensity,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}}class en extends kl{constructor(e){super(),this.isMeshPhysicalMaterial=!0,this.defines={STANDARD:"",PHYSICAL:""},this.type="MeshPhysicalMaterial",this.anisotropyRotation=0,this.anisotropyMap=null,this.clearcoatMap=null,this.clearcoatRoughness=0,this.clearcoatRoughnessMap=null,this.clearcoatNormalScale=new Ee(1,1),this.clearcoatNormalMap=null,this.ior=1.5,Object.defineProperty(this,"reflectivity",{get:function(){return Ve(2.5*(this.ior-1)/(this.ior+1),0,1)},set:function(t){this.ior=(1+.4*t)/(1-.4*t)}}),this.iridescenceMap=null,this.iridescenceIOR=1.3,this.iridescenceThicknessRange=[100,400],this.iridescenceThicknessMap=null,this.sheenColor=new le(0),this.sheenColorMap=null,this.sheenRoughness=1,this.sheenRoughnessMap=null,this.transmissionMap=null,this.thickness=0,this.thicknessMap=null,this.attenuationDistance=1/0,this.attenuationColor=new le(1,1,1),this.specularIntensity=1,this.specularIntensityMap=null,this.specularColor=new le(1,1,1),this.specularColorMap=null,this._anisotropy=0,this._clearcoat=0,this._dispersion=0,this._iridescence=0,this._sheen=0,this._transmission=0,this.setValues(e)}get anisotropy(){return this._anisotropy}set anisotropy(e){this._anisotropy>0!=e>0&&this.version++,this._anisotropy=e}get clearcoat(){return this._clearcoat}set clearcoat(e){this._clearcoat>0!=e>0&&this.version++,this._clearcoat=e}get iridescence(){return this._iridescence}set iridescence(e){this._iridescence>0!=e>0&&this.version++,this._iridescence=e}get dispersion(){return this._dispersion}set dispersion(e){this._dispersion>0!=e>0&&this.version++,this._dispersion=e}get sheen(){return this._sheen}set sheen(e){this._sheen>0!=e>0&&this.version++,this._sheen=e}get transmission(){return this._transmission}set transmission(e){this._transmission>0!=e>0&&this.version++,this._transmission=e}copy(e){return super.copy(e),this.defines={STANDARD:"",PHYSICAL:""},this.anisotropy=e.anisotropy,this.anisotropyRotation=e.anisotropyRotation,this.anisotropyMap=e.anisotropyMap,this.clearcoat=e.clearcoat,this.clearcoatMap=e.clearcoatMap,this.clearcoatRoughness=e.clearcoatRoughness,this.clearcoatRoughnessMap=e.clearcoatRoughnessMap,this.clearcoatNormalMap=e.clearcoatNormalMap,this.clearcoatNormalScale.copy(e.clearcoatNormalScale),this.dispersion=e.dispersion,this.ior=e.ior,this.iridescence=e.iridescence,this.iridescenceMap=e.iridescenceMap,this.iridescenceIOR=e.iridescenceIOR,this.iridescenceThicknessRange=[...e.iridescenceThicknessRange],this.iridescenceThicknessMap=e.iridescenceThicknessMap,this.sheen=e.sheen,this.sheenColor.copy(e.sheenColor),this.sheenColorMap=e.sheenColorMap,this.sheenRoughness=e.sheenRoughness,this.sheenRoughnessMap=e.sheenRoughnessMap,this.transmission=e.transmission,this.transmissionMap=e.transmissionMap,this.thickness=e.thickness,this.thicknessMap=e.thicknessMap,this.attenuationDistance=e.attenuationDistance,this.attenuationColor.copy(e.attenuationColor),this.specularIntensity=e.specularIntensity,this.specularIntensityMap=e.specularIntensityMap,this.specularColor.copy(e.specularColor),this.specularColorMap=e.specularColorMap,this}}class li extends gn{constructor(e){super(),this.isMeshLambertMaterial=!0,this.type="MeshLambertMaterial",this.color=new le(16777215),this.map=null,this.lightMap=null,this.lightMapIntensity=1,this.aoMap=null,this.aoMapIntensity=1,this.emissive=new le(0),this.emissiveIntensity=1,this.emissiveMap=null,this.bumpMap=null,this.bumpScale=1,this.normalMap=null,this.normalMapType=Tl,this.normalScale=new Ee(1,1),this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.specularMap=null,this.alphaMap=null,this.envMap=null,this.envMapRotation=new qt,this.combine=dl,this.reflectivity=1,this.envMapIntensity=1,this.refractionRatio=.98,this.wireframe=!1,this.wireframeLinewidth=1,this.wireframeLinecap="round",this.wireframeLinejoin="round",this.flatShading=!1,this.fog=!0,this.setValues(e)}copy(e){return super.copy(e),this.color.copy(e.color),this.map=e.map,this.lightMap=e.lightMap,this.lightMapIntensity=e.lightMapIntensity,this.aoMap=e.aoMap,this.aoMapIntensity=e.aoMapIntensity,this.emissive.copy(e.emissive),this.emissiveMap=e.emissiveMap,this.emissiveIntensity=e.emissiveIntensity,this.bumpMap=e.bumpMap,this.bumpScale=e.bumpScale,this.normalMap=e.normalMap,this.normalMapType=e.normalMapType,this.normalScale.copy(e.normalScale),this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.specularMap=e.specularMap,this.alphaMap=e.alphaMap,this.envMap=e.envMap,this.envMapRotation.copy(e.envMapRotation),this.combine=e.combine,this.reflectivity=e.reflectivity,this.envMapIntensity=e.envMapIntensity,this.refractionRatio=e.refractionRatio,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this.wireframeLinecap=e.wireframeLinecap,this.wireframeLinejoin=e.wireframeLinejoin,this.flatShading=e.flatShading,this.fog=e.fog,this}}class Kf extends gn{constructor(e){super(),this.isMeshDepthMaterial=!0,this.type="MeshDepthMaterial",this.depthPacking=Fd,this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.wireframe=!1,this.wireframeLinewidth=1,this.setValues(e)}copy(e){return super.copy(e),this.depthPacking=e.depthPacking,this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this.wireframe=e.wireframe,this.wireframeLinewidth=e.wireframeLinewidth,this}}class jf extends gn{constructor(e){super(),this.isMeshDistanceMaterial=!0,this.type="MeshDistanceMaterial",this.map=null,this.alphaMap=null,this.displacementMap=null,this.displacementScale=1,this.displacementBias=0,this.setValues(e)}copy(e){return super.copy(e),this.map=e.map,this.alphaMap=e.alphaMap,this.displacementMap=e.displacementMap,this.displacementScale=e.displacementScale,this.displacementBias=e.displacementBias,this}}function wr(r,e){return!r||r.constructor===e?r:typeof e.BYTES_PER_ELEMENT=="number"?new e(r):Array.prototype.slice.call(r)}function Zf(r){function e(i,s){return r[i]-r[s]}const t=r.length,n=new Array(t);for(let i=0;i!==t;++i)n[i]=i;return n.sort(e),n}function Xc(r,e,t){const n=r.length,i=new r.constructor(n);for(let s=0,a=0;a!==n;++s){const l=t[s]*e;for(let c=0;c!==e;++c)i[a++]=r[l+c]}return i}function Iu(r,e,t,n){let i=1,s=r[0];for(;s!==void 0&&s[n]===void 0;)s=r[i++];if(s===void 0)return;let a=s[n];if(a!==void 0)if(Array.isArray(a))do a=s[n],a!==void 0&&(e.push(s.time),t.push(...a)),s=r[i++];while(s!==void 0);else if(a.toArray!==void 0)do a=s[n],a!==void 0&&(e.push(s.time),a.toArray(t,t.length)),s=r[i++];while(s!==void 0);else do a=s[n],a!==void 0&&(e.push(s.time),t.push(a)),s=r[i++];while(s!==void 0)}class fs{constructor(e,t,n,i){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=i!==void 0?i:new t.constructor(n),this.sampleValues=t,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(e){const t=this.parameterPositions;let n=this._cachedIndex,i=t[n],s=t[n-1];n:{e:{let a;t:{i:if(!(e<i)){for(let l=n+2;;){if(i===void 0){if(e<s)break i;return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===l)break;if(s=i,i=t[++n],e<i)break e}a=t.length;break t}if(!(e>=s)){const l=t[1];e<l&&(n=2,s=l);for(let c=n-2;;){if(s===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===c)break;if(i=s,s=t[--n-1],e>=s)break e}a=n,n=0;break t}break n}for(;n<a;){const l=n+a>>>1;e<t[l]?a=l:n=l+1}if(i=t[n],s=t[n-1],s===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===void 0)return n=t.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,s,i)}return this.interpolate_(n,s,e,i)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){const t=this.resultBuffer,n=this.sampleValues,i=this.valueSize,s=e*i;for(let a=0;a!==i;++a)t[a]=n[s+a];return t}interpolate_(){throw new Error("call to abstract method")}intervalChanged_(){}}class Qf extends fs{constructor(e,t,n,i){super(e,t,n,i),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:hc,endingEnd:hc}}intervalChanged_(e,t,n){const i=this.parameterPositions;let s=e-2,a=e+1,l=i[s],c=i[a];if(l===void 0)switch(this.getSettings_().endingStart){case uc:s=e,l=2*t-n;break;case dc:s=i.length-2,l=t+i[s]-i[s+1];break;default:s=e,l=n}if(c===void 0)switch(this.getSettings_().endingEnd){case uc:a=e,c=2*n-t;break;case dc:a=1,c=n+i[1]-i[0];break;default:a=e-1,c=t}const u=(n-t)*.5,f=this.valueSize;this._weightPrev=u/(t-l),this._weightNext=u/(c-n),this._offsetPrev=s*f,this._offsetNext=a*f}interpolate_(e,t,n,i){const s=this.resultBuffer,a=this.sampleValues,l=this.valueSize,c=e*l,u=c-l,f=this._offsetPrev,o=this._offsetNext,h=this._weightPrev,d=this._weightNext,p=(n-t)/(i-t),_=p*p,g=_*p,m=-h*g+2*h*_-h*p,x=(1+h)*g+(-1.5-2*h)*_+(-.5+h)*p+1,M=(-1-d)*g+(1.5+d)*_+.5*p,S=d*g-d*_;for(let E=0;E!==l;++E)s[E]=m*a[f+E]+x*a[u+E]+M*a[c+E]+S*a[o+E];return s}}class Jf extends fs{constructor(e,t,n,i){super(e,t,n,i)}interpolate_(e,t,n,i){const s=this.resultBuffer,a=this.sampleValues,l=this.valueSize,c=e*l,u=c-l,f=(n-t)/(i-t),o=1-f;for(let h=0;h!==l;++h)s[h]=a[u+h]*o+a[c+h]*f;return s}}class ep extends fs{constructor(e,t,n,i){super(e,t,n,i)}interpolate_(e){return this.copySampleValue_(e-1)}}class tp extends fs{interpolate_(e,t,n,i){const s=this.resultBuffer,a=this.sampleValues,l=this.valueSize,c=e*l,u=c-l,f=this.settings||this.DefaultSettings_,o=f.inTangents,h=f.outTangents;if(!o||!h){const _=(n-t)/(i-t),g=1-_;for(let m=0;m!==l;++m)s[m]=a[u+m]*g+a[c+m]*_;return s}const d=l*2,p=e-1;for(let _=0;_!==l;++_){const g=a[u+_],m=a[c+_],x=p*d+_*2,M=h[x],S=h[x+1],E=e*d+_*2,T=o[E],P=o[E+1];let v=(n-t)/(i-t),b,U,C,D,O;for(let B=0;B<8;B++){b=v*v,U=b*v,C=1-v,D=C*C,O=D*C;const k=O*t+3*D*v*M+3*C*b*T+U*i-n;if(Math.abs(k)<1e-10)break;const V=3*D*(M-t)+6*C*v*(T-M)+3*b*(i-T);if(Math.abs(V)<1e-10)break;v=v-k/V,v=Math.max(0,Math.min(1,v))}s[_]=O*g+3*D*v*S+3*C*b*P+U*m}return s}}class xn{constructor(e,t,n,i){if(e===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(t===void 0||t.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+e);this.name=e,this.times=wr(t,this.TimeBufferType),this.values=wr(n,this.ValueBufferType),this.setInterpolation(i||this.DefaultInterpolation)}static toJSON(e){const t=e.constructor;let n;if(t.toJSON!==this.toJSON)n=t.toJSON(e);else{n={name:e.name,times:wr(e.times,Array),values:wr(e.values,Array)};const i=e.getInterpolation();i!==e.DefaultInterpolation&&(n.interpolation=i)}return n.type=e.ValueTypeName,n}InterpolantFactoryMethodDiscrete(e){return new ep(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new Jf(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new Qf(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){const t=new tp(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.settings=this.settings),t}setInterpolation(e){let t;switch(e){case Ws:t=this.InterpolantFactoryMethodDiscrete;break;case Xs:t=this.InterpolantFactoryMethodLinear;break;case ha:t=this.InterpolantFactoryMethodSmooth;break;case cc:t=this.InterpolantFactoryMethodBezier;break}if(t===void 0){const n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return we("KeyframeTrack:",n),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return Ws;case this.InterpolantFactoryMethodLinear:return Xs;case this.InterpolantFactoryMethodSmooth:return ha;case this.InterpolantFactoryMethodBezier:return cc}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){const t=this.times;for(let n=0,i=t.length;n!==i;++n)t[n]+=e}return this}scale(e){if(e!==1){const t=this.times;for(let n=0,i=t.length;n!==i;++n)t[n]*=e}return this}trim(e,t){const n=this.times,i=n.length;let s=0,a=i-1;for(;s!==i&&n[s]<e;)++s;for(;a!==-1&&n[a]>t;)--a;if(++a,s!==0||a!==i){s>=a&&(a=Math.max(a,1),s=a-1);const l=this.getValueSize();this.times=n.slice(s,a),this.values=this.values.slice(s*l,a*l)}return this}validate(){let e=!0;const t=this.getValueSize();t-Math.floor(t)!==0&&(Pe("KeyframeTrack: Invalid value size in track.",this),e=!1);const n=this.times,i=this.values,s=n.length;s===0&&(Pe("KeyframeTrack: Track is empty.",this),e=!1);let a=null;for(let l=0;l!==s;l++){const c=n[l];if(typeof c=="number"&&isNaN(c)){Pe("KeyframeTrack: Time is not a valid number.",this,l,c),e=!1;break}if(a!==null&&a>c){Pe("KeyframeTrack: Out of order keys.",this,l,c,a),e=!1;break}a=c}if(i!==void 0&&Wd(i))for(let l=0,c=i.length;l!==c;++l){const u=i[l];if(isNaN(u)){Pe("KeyframeTrack: Value is not a valid number.",this,l,u),e=!1;break}}return e}optimize(){const e=this.times.slice(),t=this.values.slice(),n=this.getValueSize(),i=this.getInterpolation()===ha,s=e.length-1;let a=1;for(let l=1;l<s;++l){let c=!1;const u=e[l],f=e[l+1];if(u!==f&&(l!==1||u!==e[0]))if(i)c=!0;else{const o=l*n,h=o-n,d=o+n;for(let p=0;p!==n;++p){const _=t[o+p];if(_!==t[h+p]||_!==t[d+p]){c=!0;break}}}if(c){if(l!==a){e[a]=e[l];const o=l*n,h=a*n;for(let d=0;d!==n;++d)t[h+d]=t[o+d]}++a}}if(s>0){e[a]=e[s];for(let l=s*n,c=a*n,u=0;u!==n;++u)t[c+u]=t[l+u];++a}return a!==e.length?(this.times=e.slice(0,a),this.values=t.slice(0,a*n)):(this.times=e,this.values=t),this}clone(){const e=this.times.slice(),t=this.values.slice(),n=this.constructor,i=new n(this.name,e,t);return i.createInterpolant=this.createInterpolant,i}}xn.prototype.ValueTypeName="";xn.prototype.TimeBufferType=Float32Array;xn.prototype.ValueBufferType=Float32Array;xn.prototype.DefaultInterpolation=Xs;class ps extends xn{constructor(e,t,n){super(e,t,n)}}ps.prototype.ValueTypeName="bool";ps.prototype.ValueBufferType=Array;ps.prototype.DefaultInterpolation=Ws;ps.prototype.InterpolantFactoryMethodLinear=void 0;ps.prototype.InterpolantFactoryMethodSmooth=void 0;class Lu extends xn{constructor(e,t,n,i){super(e,t,n,i)}}Lu.prototype.ValueTypeName="color";class os extends xn{constructor(e,t,n,i){super(e,t,n,i)}}os.prototype.ValueTypeName="number";class np extends fs{constructor(e,t,n,i){super(e,t,n,i)}interpolate_(e,t,n,i){const s=this.resultBuffer,a=this.sampleValues,l=this.valueSize,c=(n-t)/(i-t);let u=e*l;for(let f=u+l;u!==f;u+=4)pt.slerpFlat(s,0,a,u-l,a,u,c);return s}}class ls extends xn{constructor(e,t,n,i){super(e,t,n,i)}InterpolantFactoryMethodLinear(e){return new np(this.times,this.values,this.getValueSize(),e)}}ls.prototype.ValueTypeName="quaternion";ls.prototype.InterpolantFactoryMethodSmooth=void 0;class ms extends xn{constructor(e,t,n){super(e,t,n)}}ms.prototype.ValueTypeName="string";ms.prototype.ValueBufferType=Array;ms.prototype.DefaultInterpolation=Ws;ms.prototype.InterpolantFactoryMethodLinear=void 0;ms.prototype.InterpolantFactoryMethodSmooth=void 0;class cs extends xn{constructor(e,t,n,i){super(e,t,n,i)}}cs.prototype.ValueTypeName="vector";class ip{constructor(e="",t=-1,n=[],i=Dd){this.name=e,this.tracks=n,this.duration=t,this.blendMode=i,this.uuid=mn(),this.userData={},this.duration<0&&this.resetDuration()}static parse(e){const t=[],n=e.tracks,i=1/(e.fps||1);for(let a=0,l=n.length;a!==l;++a)t.push(rp(n[a]).scale(i));const s=new this(e.name,e.duration,t,e.blendMode);return s.uuid=e.uuid,s.userData=JSON.parse(e.userData||"{}"),s}static toJSON(e){const t=[],n=e.tracks,i={name:e.name,duration:e.duration,tracks:t,uuid:e.uuid,blendMode:e.blendMode,userData:JSON.stringify(e.userData)};for(let s=0,a=n.length;s!==a;++s)t.push(xn.toJSON(n[s]));return i}static CreateFromMorphTargetSequence(e,t,n,i){const s=t.length,a=[];for(let l=0;l<s;l++){let c=[],u=[];c.push((l+s-1)%s,l,(l+1)%s),u.push(0,1,0);const f=Zf(c);c=Xc(c,1,f),u=Xc(u,1,f),!i&&c[0]===0&&(c.push(s),u.push(u[0])),a.push(new os(".morphTargetInfluences["+t[l].name+"]",c,u).scale(1/n))}return new this(e,-1,a)}static findByName(e,t){let n=e;if(!Array.isArray(e)){const i=e;n=i.geometry&&i.geometry.animations||i.animations}for(let i=0;i<n.length;i++)if(n[i].name===t)return n[i];return null}static CreateClipsFromMorphTargetSequences(e,t,n){const i={},s=/^([\w-]*?)([\d]+)$/;for(let l=0,c=e.length;l<c;l++){const u=e[l],f=u.name.match(s);if(f&&f.length>1){const o=f[1];let h=i[o];h||(i[o]=h=[]),h.push(u)}}const a=[];for(const l in i)a.push(this.CreateFromMorphTargetSequence(l,i[l],t,n));return a}static parseAnimation(e,t){if(we("AnimationClip: parseAnimation() is deprecated and will be removed with r185"),!e)return Pe("AnimationClip: No animation in JSONLoader data."),null;const n=function(o,h,d,p,_){if(d.length!==0){const g=[],m=[];Iu(d,g,m,p),g.length!==0&&_.push(new o(h,g,m))}},i=[],s=e.name||"default",a=e.fps||30,l=e.blendMode;let c=e.length||-1;const u=e.hierarchy||[];for(let o=0;o<u.length;o++){const h=u[o].keys;if(!(!h||h.length===0))if(h[0].morphTargets){const d={};let p;for(p=0;p<h.length;p++)if(h[p].morphTargets)for(let _=0;_<h[p].morphTargets.length;_++)d[h[p].morphTargets[_]]=-1;for(const _ in d){const g=[],m=[];for(let x=0;x!==h[p].morphTargets.length;++x){const M=h[p];g.push(M.time),m.push(M.morphTarget===_?1:0)}i.push(new os(".morphTargetInfluence["+_+"]",g,m))}c=d.length*a}else{const d=".bones["+t[o].name+"]";n(cs,d+".position",h,"pos",i),n(ls,d+".quaternion",h,"rot",i),n(cs,d+".scale",h,"scl",i)}}return i.length===0?null:new this(s,c,i,l)}resetDuration(){const e=this.tracks;let t=0;for(let n=0,i=e.length;n!==i;++n){const s=this.tracks[n];t=Math.max(t,s.times[s.times.length-1])}return this.duration=t,this}trim(){for(let e=0;e<this.tracks.length;e++)this.tracks[e].trim(0,this.duration);return this}validate(){let e=!0;for(let t=0;t<this.tracks.length;t++)e=e&&this.tracks[t].validate();return e}optimize(){for(let e=0;e<this.tracks.length;e++)this.tracks[e].optimize();return this}clone(){const e=[];for(let n=0;n<this.tracks.length;n++)e.push(this.tracks[n].clone());const t=new this.constructor(this.name,this.duration,e,this.blendMode);return t.userData=JSON.parse(JSON.stringify(this.userData)),t}toJSON(){return this.constructor.toJSON(this)}}function sp(r){switch(r.toLowerCase()){case"scalar":case"double":case"float":case"number":case"integer":return os;case"vector":case"vector2":case"vector3":case"vector4":return cs;case"color":return Lu;case"quaternion":return ls;case"bool":case"boolean":return ps;case"string":return ms}throw new Error("THREE.KeyframeTrack: Unsupported typeName: "+r)}function rp(r){if(r.type===void 0)throw new Error("THREE.KeyframeTrack: track type undefined, can not parse");const e=sp(r.type);if(r.times===void 0){const t=[],n=[];Iu(r.keys,t,n,"value"),r.times=t,r.values=n}return e.parse!==void 0?e.parse(r):new e(r.name,r.times,r.values,r.interpolation)}const Hn={enabled:!1,files:{},add:function(r,e){this.enabled!==!1&&(qc(r)||(this.files[r]=e))},get:function(r){if(this.enabled!==!1&&!qc(r))return this.files[r]},remove:function(r){delete this.files[r]},clear:function(){this.files={}}};function qc(r){try{const e=r.slice(r.indexOf(":")+1);return new URL(e).protocol==="blob:"}catch{return!1}}class ap{constructor(e,t,n){const i=this;let s=!1,a=0,l=0,c;const u=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=n,this._abortController=null,this.itemStart=function(f){l++,s===!1&&i.onStart!==void 0&&i.onStart(f,a,l),s=!0},this.itemEnd=function(f){a++,i.onProgress!==void 0&&i.onProgress(f,a,l),a===l&&(s=!1,i.onLoad!==void 0&&i.onLoad())},this.itemError=function(f){i.onError!==void 0&&i.onError(f)},this.resolveURL=function(f){return c?c(f):f},this.setURLModifier=function(f){return c=f,this},this.addHandler=function(f,o){return u.push(f,o),this},this.removeHandler=function(f){const o=u.indexOf(f);return o!==-1&&u.splice(o,2),this},this.getHandler=function(f){for(let o=0,h=u.length;o<h;o+=2){const d=u[o],p=u[o+1];if(d.global&&(d.lastIndex=0),d.test(f))return p}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}}const op=new ap;class gs{constructor(e){this.manager=e!==void 0?e:op,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(e,t){const n=this;return new Promise(function(i,s){n.load(e,i,t,s)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}abort(){return this}}gs.DEFAULT_MATERIAL_NAME="__DEFAULT";const zn={};class lp extends Error{constructor(e,t){super(e),this.response=t}}class Du extends gs{constructor(e){super(e),this.mimeType="",this.responseType="",this._abortController=new AbortController}load(e,t,n,i){e===void 0&&(e=""),this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);const s=Hn.get(`file:${e}`);if(s!==void 0)return this.manager.itemStart(e),setTimeout(()=>{t&&t(s),this.manager.itemEnd(e)},0),s;if(zn[e]!==void 0){zn[e].push({onLoad:t,onProgress:n,onError:i});return}zn[e]=[],zn[e].push({onLoad:t,onProgress:n,onError:i});const a=new Request(e,{headers:new Headers(this.requestHeader),credentials:this.withCredentials?"include":"same-origin",signal:typeof AbortSignal.any=="function"?AbortSignal.any([this._abortController.signal,this.manager.abortController.signal]):this._abortController.signal}),l=this.mimeType,c=this.responseType;fetch(a).then(u=>{if(u.status===200||u.status===0){if(u.status===0&&we("FileLoader: HTTP Status 0 received."),typeof ReadableStream>"u"||u.body===void 0||u.body.getReader===void 0)return u;const f=zn[e],o=u.body.getReader(),h=u.headers.get("X-File-Size")||u.headers.get("Content-Length"),d=h?parseInt(h):0,p=d!==0;let _=0;const g=new ReadableStream({start(m){x();function x(){o.read().then(({done:M,value:S})=>{if(M)m.close();else{_+=S.byteLength;const E=new ProgressEvent("progress",{lengthComputable:p,loaded:_,total:d});for(let T=0,P=f.length;T<P;T++){const v=f[T];v.onProgress&&v.onProgress(E)}m.enqueue(S),x()}},M=>{m.error(M)})}}});return new Response(g)}else throw new lp(`fetch for "${u.url}" responded with ${u.status}: ${u.statusText}`,u)}).then(u=>{switch(c){case"arraybuffer":return u.arrayBuffer();case"blob":return u.blob();case"document":return u.text().then(f=>new DOMParser().parseFromString(f,l));case"json":return u.json();default:if(l==="")return u.text();{const o=/charset="?([^;"\s]*)"?/i.exec(l),h=o&&o[1]?o[1].toLowerCase():void 0,d=new TextDecoder(h);return u.arrayBuffer().then(p=>d.decode(p))}}}).then(u=>{Hn.add(`file:${e}`,u);const f=zn[e];delete zn[e];for(let o=0,h=f.length;o<h;o++){const d=f[o];d.onLoad&&d.onLoad(u)}}).catch(u=>{const f=zn[e];if(f===void 0)throw this.manager.itemError(e),u;delete zn[e];for(let o=0,h=f.length;o<h;o++){const d=f[o];d.onError&&d.onError(u)}this.manager.itemError(e)}).finally(()=>{this.manager.itemEnd(e)}),this.manager.itemStart(e)}setResponseType(e){return this.responseType=e,this}setMimeType(e){return this.mimeType=e,this}abort(){return this._abortController.abort(),this._abortController=new AbortController,this}}const Bi=new WeakMap;class cp extends gs{constructor(e){super(e)}load(e,t,n,i){this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);const s=this,a=Hn.get(`image:${e}`);if(a!==void 0){if(a.complete===!0)s.manager.itemStart(e),setTimeout(function(){t&&t(a),s.manager.itemEnd(e)},0);else{let o=Bi.get(a);o===void 0&&(o=[],Bi.set(a,o)),o.push({onLoad:t,onError:i})}return a}const l=Ys("img");function c(){f(),t&&t(this);const o=Bi.get(this)||[];for(let h=0;h<o.length;h++){const d=o[h];d.onLoad&&d.onLoad(this)}Bi.delete(this),s.manager.itemEnd(e)}function u(o){f(),i&&i(o),Hn.remove(`image:${e}`);const h=Bi.get(this)||[];for(let d=0;d<h.length;d++){const p=h[d];p.onError&&p.onError(o)}Bi.delete(this),s.manager.itemError(e),s.manager.itemEnd(e)}function f(){l.removeEventListener("load",c,!1),l.removeEventListener("error",u,!1)}return l.addEventListener("load",c,!1),l.addEventListener("error",u,!1),e.slice(0,5)!=="data:"&&this.crossOrigin!==void 0&&(l.crossOrigin=this.crossOrigin),Hn.add(`image:${e}`,l),s.manager.itemStart(e),l.src=e,l}}class hp extends gs{constructor(e){super(e)}load(e,t,n,i){const s=new Ct,a=new cp(this.manager);return a.setCrossOrigin(this.crossOrigin),a.setPath(this.path),a.load(e,function(l){s.image=l,s.needsUpdate=!0,t!==void 0&&t(s)},n,i),s}}class zl extends je{constructor(e,t=1){super(),this.isLight=!0,this.type="Light",this.color=new le(e),this.intensity=t}dispose(){this.dispatchEvent({type:"dispose"})}copy(e,t){return super.copy(e,t),this.color.copy(e.color),this.intensity=e.intensity,this}toJSON(e){const t=super.toJSON(e);return t.object.color=this.color.getHex(),t.object.intensity=this.intensity,t}}const Ua=new De,Yc=new R,$c=new R;class Gl{constructor(e){this.camera=e,this.intensity=1,this.bias=0,this.biasNode=null,this.normalBias=0,this.radius=1,this.blurSamples=8,this.mapSize=new Ee(512,512),this.mapType=Yt,this.map=null,this.mapPass=null,this.matrix=new De,this.autoUpdate=!0,this.needsUpdate=!1,this._frustum=new Dl,this._frameExtents=new Ee(1,1),this._viewportCount=1,this._viewports=[new gt(0,0,1,1)]}getViewportCount(){return this._viewportCount}getFrustum(){return this._frustum}updateMatrices(e){const t=this.camera,n=this.matrix;Yc.setFromMatrixPosition(e.matrixWorld),t.position.copy(Yc),$c.setFromMatrixPosition(e.target.matrixWorld),t.lookAt($c),t.updateMatrixWorld(),Ua.multiplyMatrices(t.projectionMatrix,t.matrixWorldInverse),this._frustum.setFromProjectionMatrix(Ua,t.coordinateSystem,t.reversedDepth),t.coordinateSystem===qs||t.reversedDepth?n.set(.5,0,0,.5,0,.5,0,.5,0,0,1,0,0,0,0,1):n.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),n.multiply(Ua)}getViewport(e){return this._viewports[e]}getFrameExtents(){return this._frameExtents}dispose(){this.map&&this.map.dispose(),this.mapPass&&this.mapPass.dispose()}copy(e){return this.camera=e.camera.clone(),this.intensity=e.intensity,this.bias=e.bias,this.radius=e.radius,this.autoUpdate=e.autoUpdate,this.needsUpdate=e.needsUpdate,this.normalBias=e.normalBias,this.blurSamples=e.blurSamples,this.mapSize.copy(e.mapSize),this.biasNode=e.biasNode,this}clone(){return new this.constructor().copy(this)}toJSON(){const e={};return this.intensity!==1&&(e.intensity=this.intensity),this.bias!==0&&(e.bias=this.bias),this.normalBias!==0&&(e.normalBias=this.normalBias),this.radius!==1&&(e.radius=this.radius),(this.mapSize.x!==512||this.mapSize.y!==512)&&(e.mapSize=this.mapSize.toArray()),e.camera=this.camera.toJSON(!1).object,delete e.camera.matrix,e}}const Tr=new R,Er=new pt,yn=new R;class Nu extends je{constructor(){super(),this.isCamera=!0,this.type="Camera",this.matrixWorldInverse=new De,this.projectionMatrix=new De,this.projectionMatrixInverse=new De,this.coordinateSystem=En,this._reversedDepth=!1}get reversedDepth(){return this._reversedDepth}copy(e,t){return super.copy(e,t),this.matrixWorldInverse.copy(e.matrixWorldInverse),this.projectionMatrix.copy(e.projectionMatrix),this.projectionMatrixInverse.copy(e.projectionMatrixInverse),this.coordinateSystem=e.coordinateSystem,this}getWorldDirection(e){return super.getWorldDirection(e).negate()}updateMatrixWorld(e){super.updateMatrixWorld(e),this.matrixWorld.decompose(Tr,Er,yn),yn.x===1&&yn.y===1&&yn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Tr,Er,yn.set(1,1,1)).invert()}updateWorldMatrix(e,t){super.updateWorldMatrix(e,t),this.matrixWorld.decompose(Tr,Er,yn),yn.x===1&&yn.y===1&&yn.z===1?this.matrixWorldInverse.copy(this.matrixWorld).invert():this.matrixWorldInverse.compose(Tr,Er,yn.set(1,1,1)).invert()}clone(){return new this.constructor().copy(this)}}const ti=new R,Kc=new Ee,jc=new Ee;class Ht extends Nu{constructor(e=50,t=1,n=.1,i=2e3){super(),this.isPerspectiveCamera=!0,this.type="PerspectiveCamera",this.fov=e,this.zoom=1,this.near=n,this.far=i,this.focus=10,this.aspect=t,this.view=null,this.filmGauge=35,this.filmOffset=0,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.fov=e.fov,this.zoom=e.zoom,this.near=e.near,this.far=e.far,this.focus=e.focus,this.aspect=e.aspect,this.view=e.view===null?null:Object.assign({},e.view),this.filmGauge=e.filmGauge,this.filmOffset=e.filmOffset,this}setFocalLength(e){const t=.5*this.getFilmHeight()/e;this.fov=ss*2*Math.atan(t),this.updateProjectionMatrix()}getFocalLength(){const e=Math.tan(Bs*.5*this.fov);return .5*this.getFilmHeight()/e}getEffectiveFOV(){return ss*2*Math.atan(Math.tan(Bs*.5*this.fov)/this.zoom)}getFilmWidth(){return this.filmGauge*Math.min(this.aspect,1)}getFilmHeight(){return this.filmGauge/Math.max(this.aspect,1)}getViewBounds(e,t,n){ti.set(-1,-1,.5).applyMatrix4(this.projectionMatrixInverse),t.set(ti.x,ti.y).multiplyScalar(-e/ti.z),ti.set(1,1,.5).applyMatrix4(this.projectionMatrixInverse),n.set(ti.x,ti.y).multiplyScalar(-e/ti.z)}getViewSize(e,t){return this.getViewBounds(e,Kc,jc),t.subVectors(jc,Kc)}setViewOffset(e,t,n,i,s,a){this.aspect=e/t,this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=i,this.view.width=s,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const e=this.near;let t=e*Math.tan(Bs*.5*this.fov)/this.zoom,n=2*t,i=this.aspect*n,s=-.5*i;const a=this.view;if(this.view!==null&&this.view.enabled){const c=a.fullWidth,u=a.fullHeight;s+=a.offsetX*i/c,t-=a.offsetY*n/u,i*=a.width/c,n*=a.height/u}const l=this.filmOffset;l!==0&&(s+=e*l/this.getFilmWidth()),this.projectionMatrix.makePerspective(s,s+i,t,t-n,e,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){const t=super.toJSON(e);return t.object.fov=this.fov,t.object.zoom=this.zoom,t.object.near=this.near,t.object.far=this.far,t.object.focus=this.focus,t.object.aspect=this.aspect,this.view!==null&&(t.object.view=Object.assign({},this.view)),t.object.filmGauge=this.filmGauge,t.object.filmOffset=this.filmOffset,t}}class up extends Gl{constructor(){super(new Ht(50,1,.5,500)),this.isSpotLightShadow=!0,this.focus=1,this.aspect=1}updateMatrices(e){const t=this.camera,n=ss*2*e.angle*this.focus,i=this.mapSize.width/this.mapSize.height*this.aspect,s=e.distance||t.far;(n!==t.fov||i!==t.aspect||s!==t.far)&&(t.fov=n,t.aspect=i,t.far=s,t.updateProjectionMatrix()),super.updateMatrices(e)}copy(e){return super.copy(e),this.focus=e.focus,this}}class Fu extends zl{constructor(e,t,n=0,i=Math.PI/3,s=0,a=2){super(e,t),this.isSpotLight=!0,this.type="SpotLight",this.position.copy(je.DEFAULT_UP),this.updateMatrix(),this.target=new je,this.distance=n,this.angle=i,this.penumbra=s,this.decay=a,this.map=null,this.shadow=new up}get power(){return this.intensity*Math.PI}set power(e){this.intensity=e/Math.PI}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.angle=e.angle,this.penumbra=e.penumbra,this.decay=e.decay,this.target=e.target.clone(),this.map=e.map,this.shadow=e.shadow.clone(),this}toJSON(e){const t=super.toJSON(e);return t.object.distance=this.distance,t.object.angle=this.angle,t.object.decay=this.decay,t.object.penumbra=this.penumbra,t.object.target=this.target.uuid,this.map&&this.map.isTexture&&(t.object.map=this.map.toJSON(e).uuid),t.object.shadow=this.shadow.toJSON(),t}}class dp extends Gl{constructor(){super(new Ht(90,1,.5,500)),this.isPointLightShadow=!0}}class Gr extends zl{constructor(e,t,n=0,i=2){super(e,t),this.isPointLight=!0,this.type="PointLight",this.distance=n,this.decay=i,this.shadow=new dp}get power(){return this.intensity*4*Math.PI}set power(e){this.intensity=e/(4*Math.PI)}dispose(){super.dispose(),this.shadow.dispose()}copy(e,t){return super.copy(e,t),this.distance=e.distance,this.decay=e.decay,this.shadow=e.shadow.clone(),this}toJSON(e){const t=super.toJSON(e);return t.object.distance=this.distance,t.object.decay=this.decay,t.object.shadow=this.shadow.toJSON(),t}}class Qs extends Nu{constructor(e=-1,t=1,n=1,i=-1,s=.1,a=2e3){super(),this.isOrthographicCamera=!0,this.type="OrthographicCamera",this.zoom=1,this.view=null,this.left=e,this.right=t,this.top=n,this.bottom=i,this.near=s,this.far=a,this.updateProjectionMatrix()}copy(e,t){return super.copy(e,t),this.left=e.left,this.right=e.right,this.top=e.top,this.bottom=e.bottom,this.near=e.near,this.far=e.far,this.zoom=e.zoom,this.view=e.view===null?null:Object.assign({},e.view),this}setViewOffset(e,t,n,i,s,a){this.view===null&&(this.view={enabled:!0,fullWidth:1,fullHeight:1,offsetX:0,offsetY:0,width:1,height:1}),this.view.enabled=!0,this.view.fullWidth=e,this.view.fullHeight=t,this.view.offsetX=n,this.view.offsetY=i,this.view.width=s,this.view.height=a,this.updateProjectionMatrix()}clearViewOffset(){this.view!==null&&(this.view.enabled=!1),this.updateProjectionMatrix()}updateProjectionMatrix(){const e=(this.right-this.left)/(2*this.zoom),t=(this.top-this.bottom)/(2*this.zoom),n=(this.right+this.left)/2,i=(this.top+this.bottom)/2;let s=n-e,a=n+e,l=i+t,c=i-t;if(this.view!==null&&this.view.enabled){const u=(this.right-this.left)/this.view.fullWidth/this.zoom,f=(this.top-this.bottom)/this.view.fullHeight/this.zoom;s+=u*this.view.offsetX,a=s+u*this.view.width,l-=f*this.view.offsetY,c=l-f*this.view.height}this.projectionMatrix.makeOrthographic(s,a,l,c,this.near,this.far,this.coordinateSystem,this.reversedDepth),this.projectionMatrixInverse.copy(this.projectionMatrix).invert()}toJSON(e){const t=super.toJSON(e);return t.object.zoom=this.zoom,t.object.left=this.left,t.object.right=this.right,t.object.top=this.top,t.object.bottom=this.bottom,t.object.near=this.near,t.object.far=this.far,this.view!==null&&(t.object.view=Object.assign({},this.view)),t}}class fp extends Gl{constructor(){super(new Qs(-5,5,5,-5,.5,500)),this.isDirectionalLightShadow=!0}}class Uu extends zl{constructor(e,t){super(e,t),this.isDirectionalLight=!0,this.type="DirectionalLight",this.position.copy(je.DEFAULT_UP),this.updateMatrix(),this.target=new je,this.shadow=new fp}dispose(){super.dispose(),this.shadow.dispose()}copy(e){return super.copy(e),this.target=e.target.clone(),this.shadow=e.shadow.clone(),this}toJSON(e){const t=super.toJSON(e);return t.object.shadow=this.shadow.toJSON(),t.object.target=this.target.uuid,t}}class zs{static extractUrlBase(e){const t=e.lastIndexOf("/");return t===-1?"./":e.slice(0,t+1)}static resolveURL(e,t){return typeof e!="string"||e===""?"":(/^https?:\/\//i.test(t)&&/^\//.test(e)&&(t=t.replace(/(^https?:\/\/[^\/]+).*/i,"$1")),/^(https?:)?\/\//i.test(e)||/^data:.*,.*$/i.test(e)||/^blob:.*$/i.test(e)?e:t+e)}}const Oa=new WeakMap;class pp extends gs{constructor(e){super(e),this.isImageBitmapLoader=!0,typeof createImageBitmap>"u"&&we("ImageBitmapLoader: createImageBitmap() not supported."),typeof fetch>"u"&&we("ImageBitmapLoader: fetch() not supported."),this.options={premultiplyAlpha:"none"},this._abortController=new AbortController}setOptions(e){return this.options=e,this}load(e,t,n,i){e===void 0&&(e=""),this.path!==void 0&&(e=this.path+e),e=this.manager.resolveURL(e);const s=this,a=Hn.get(`image-bitmap:${e}`);if(a!==void 0){if(s.manager.itemStart(e),a.then){a.then(u=>{if(Oa.has(a)===!0)i&&i(Oa.get(a)),s.manager.itemError(e),s.manager.itemEnd(e);else return t&&t(u),s.manager.itemEnd(e),u});return}return setTimeout(function(){t&&t(a),s.manager.itemEnd(e)},0),a}const l={};l.credentials=this.crossOrigin==="anonymous"?"same-origin":"include",l.headers=this.requestHeader,l.signal=typeof AbortSignal.any=="function"?AbortSignal.any([this._abortController.signal,this.manager.abortController.signal]):this._abortController.signal;const c=fetch(e,l).then(function(u){return u.blob()}).then(function(u){return createImageBitmap(u,Object.assign(s.options,{colorSpaceConversion:"none"}))}).then(function(u){return Hn.add(`image-bitmap:${e}`,u),t&&t(u),s.manager.itemEnd(e),u}).catch(function(u){i&&i(u),Oa.set(c,u),Hn.remove(`image-bitmap:${e}`),s.manager.itemError(e),s.manager.itemEnd(e)});Hn.add(`image-bitmap:${e}`,c),s.manager.itemStart(e)}abort(){return this._abortController.abort(),this._abortController=new AbortController,this}}const ki=-90,zi=1;class mp extends je{constructor(e,t,n){super(),this.type="CubeCamera",this.renderTarget=n,this.coordinateSystem=null,this.activeMipmapLevel=0;const i=new Ht(ki,zi,e,t);i.layers=this.layers,this.add(i);const s=new Ht(ki,zi,e,t);s.layers=this.layers,this.add(s);const a=new Ht(ki,zi,e,t);a.layers=this.layers,this.add(a);const l=new Ht(ki,zi,e,t);l.layers=this.layers,this.add(l);const c=new Ht(ki,zi,e,t);c.layers=this.layers,this.add(c);const u=new Ht(ki,zi,e,t);u.layers=this.layers,this.add(u)}updateCoordinateSystem(){const e=this.coordinateSystem,t=this.children.concat(),[n,i,s,a,l,c]=t;for(const u of t)this.remove(u);if(e===En)n.up.set(0,1,0),n.lookAt(1,0,0),i.up.set(0,1,0),i.lookAt(-1,0,0),s.up.set(0,0,-1),s.lookAt(0,1,0),a.up.set(0,0,1),a.lookAt(0,-1,0),l.up.set(0,1,0),l.lookAt(0,0,1),c.up.set(0,1,0),c.lookAt(0,0,-1);else if(e===qs)n.up.set(0,-1,0),n.lookAt(-1,0,0),i.up.set(0,-1,0),i.lookAt(1,0,0),s.up.set(0,0,1),s.lookAt(0,1,0),a.up.set(0,0,-1),a.lookAt(0,-1,0),l.up.set(0,-1,0),l.lookAt(0,0,1),c.up.set(0,-1,0),c.lookAt(0,0,-1);else throw new Error("THREE.CubeCamera.updateCoordinateSystem(): Invalid coordinate system: "+e);for(const u of t)this.add(u),u.updateMatrixWorld()}update(e,t){this.parent===null&&this.updateMatrixWorld();const{renderTarget:n,activeMipmapLevel:i}=this;this.coordinateSystem!==e.coordinateSystem&&(this.coordinateSystem=e.coordinateSystem,this.updateCoordinateSystem());const[s,a,l,c,u,f]=this.children,o=e.getRenderTarget(),h=e.getActiveCubeFace(),d=e.getActiveMipmapLevel(),p=e.xr.enabled;e.xr.enabled=!1;const _=n.texture.generateMipmaps;n.texture.generateMipmaps=!1;let g=!1;e.isWebGLRenderer===!0?g=e.state.buffers.depth.getReversed():g=e.reversedDepthBuffer,e.setRenderTarget(n,0,i),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,s),e.setRenderTarget(n,1,i),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,a),e.setRenderTarget(n,2,i),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,l),e.setRenderTarget(n,3,i),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,c),e.setRenderTarget(n,4,i),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,u),n.texture.generateMipmaps=_,e.setRenderTarget(n,5,i),g&&e.autoClear===!1&&e.clearDepth(),e.render(t,f),e.setRenderTarget(o,h,d),e.xr.enabled=p,n.texture.needsPMREMUpdate=!0}}class gp extends Ht{constructor(e=[]){super(),this.isArrayCamera=!0,this.isMultiViewCamera=!1,this.cameras=e}}class _p{constructor(){this._previousTime=0,this._currentTime=0,this._startTime=performance.now(),this._delta=0,this._elapsed=0,this._timescale=1,this._document=null,this._pageVisibilityHandler=null}connect(e){this._document=e,e.hidden!==void 0&&(this._pageVisibilityHandler=xp.bind(this),e.addEventListener("visibilitychange",this._pageVisibilityHandler,!1))}disconnect(){this._pageVisibilityHandler!==null&&(this._document.removeEventListener("visibilitychange",this._pageVisibilityHandler),this._pageVisibilityHandler=null),this._document=null}getDelta(){return this._delta/1e3}getElapsed(){return this._elapsed/1e3}getTimescale(){return this._timescale}setTimescale(e){return this._timescale=e,this}reset(){return this._currentTime=performance.now()-this._startTime,this}dispose(){this.disconnect()}update(e){return this._pageVisibilityHandler!==null&&this._document.hidden===!0?this._delta=0:(this._previousTime=this._currentTime,this._currentTime=(e!==void 0?e:performance.now())-this._startTime,this._delta=(this._currentTime-this._previousTime)*this._timescale,this._elapsed+=this._delta),this}}function xp(){this._document.hidden===!1&&this.reset()}const Vl="\\[\\]\\.:\\/",vp=new RegExp("["+Vl+"]","g"),Hl="[^"+Vl+"]",yp="[^"+Vl.replace("\\.","")+"]",Mp=/((?:WC+[\/:])*)/.source.replace("WC",Hl),Sp=/(WCOD+)?/.source.replace("WCOD",yp),bp=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Hl),wp=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Hl),Tp=new RegExp("^"+Mp+Sp+bp+wp+"$"),Ep=["material","materials","bones","map"];class Ap{constructor(e,t,n){const i=n||it.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,i)}getValue(e,t){this.bind();const n=this._targetGroup.nCachedObjects_,i=this._bindings[n];i!==void 0&&i.getValue(e,t)}setValue(e,t){const n=this._bindings;for(let i=this._targetGroup.nCachedObjects_,s=n.length;i!==s;++i)n[i].setValue(e,t)}bind(){const e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].bind()}unbind(){const e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,n=e.length;t!==n;++t)e[t].unbind()}}class it{constructor(e,t,n){this.path=t,this.parsedPath=n||it.parseTrackName(t),this.node=it.findNode(e,this.parsedPath.nodeName),this.rootNode=e,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(e,t,n){return e&&e.isAnimationObjectGroup?new it.Composite(e,t,n):new it(e,t,n)}static sanitizeNodeName(e){return e.replace(/\s/g,"_").replace(vp,"")}static parseTrackName(e){const t=Tp.exec(e);if(t===null)throw new Error("PropertyBinding: Cannot parse trackName: "+e);const n={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},i=n.nodeName&&n.nodeName.lastIndexOf(".");if(i!==void 0&&i!==-1){const s=n.nodeName.substring(i+1);Ep.indexOf(s)!==-1&&(n.nodeName=n.nodeName.substring(0,i),n.objectName=s)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("PropertyBinding: can not parse propertyName from trackName: "+e);return n}static findNode(e,t){if(t===void 0||t===""||t==="."||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){const n=e.skeleton.getBoneByName(t);if(n!==void 0)return n}if(e.children){const n=function(s){for(let a=0;a<s.length;a++){const l=s[a];if(l.name===t||l.uuid===t)return l;const c=n(l.children);if(c)return c}return null},i=n(e.children);if(i)return i}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){const n=this.resolvedProperty;for(let i=0,s=n.length;i!==s;++i)e[t++]=n[i]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){const n=this.resolvedProperty;for(let i=0,s=n.length;i!==s;++i)n[i]=e[t++]}_setValue_array_setNeedsUpdate(e,t){const n=this.resolvedProperty;for(let i=0,s=n.length;i!==s;++i)n[i]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){const n=this.resolvedProperty;for(let i=0,s=n.length;i!==s;++i)n[i]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let e=this.node;const t=this.parsedPath,n=t.objectName,i=t.propertyName;let s=t.propertyIndex;if(e||(e=it.findNode(this.rootNode,t.nodeName),this.node=e),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!e){we("PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let u=t.objectIndex;switch(n){case"materials":if(!e.material){Pe("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.materials){Pe("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}e=e.material.materials;break;case"bones":if(!e.skeleton){Pe("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}e=e.skeleton.bones;for(let f=0;f<e.length;f++)if(e[f].name===u){u=f;break}break;case"map":if("map"in e){e=e.map;break}if(!e.material){Pe("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.map){Pe("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}e=e.material.map;break;default:if(e[n]===void 0){Pe("PropertyBinding: Can not bind to objectName of node undefined.",this);return}e=e[n]}if(u!==void 0){if(e[u]===void 0){Pe("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,e);return}e=e[u]}}const a=e[i];if(a===void 0){const u=t.nodeName;Pe("PropertyBinding: Trying to update property for track: "+u+"."+i+" but it wasn't found.",e);return}let l=this.Versioning.None;this.targetObject=e,e.isMaterial===!0?l=this.Versioning.NeedsUpdate:e.isObject3D===!0&&(l=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(s!==void 0){if(i==="morphTargetInfluences"){if(!e.geometry){Pe("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!e.geometry.morphAttributes){Pe("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}e.morphTargetDictionary[s]!==void 0&&(s=e.morphTargetDictionary[s])}c=this.BindingType.ArrayElement,this.resolvedProperty=a,this.propertyIndex=s}else a.fromArray!==void 0&&a.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=a):Array.isArray(a)?(c=this.BindingType.EntireArray,this.resolvedProperty=a):this.propertyName=i;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][l]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}}it.Composite=Ap;it.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};it.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};it.prototype.GetterByBindingType=[it.prototype._getValue_direct,it.prototype._getValue_array,it.prototype._getValue_arrayElement,it.prototype._getValue_toArray];it.prototype.SetterByBindingTypeAndVersioning=[[it.prototype._setValue_direct,it.prototype._setValue_direct_setNeedsUpdate,it.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[it.prototype._setValue_array,it.prototype._setValue_array_setNeedsUpdate,it.prototype._setValue_array_setMatrixWorldNeedsUpdate],[it.prototype._setValue_arrayElement,it.prototype._setValue_arrayElement_setNeedsUpdate,it.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[it.prototype._setValue_fromArray,it.prototype._setValue_fromArray_setNeedsUpdate,it.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];function Zc(r,e,t,n){const i=Rp(n);switch(t){case pu:return r*e;case ea:return r*e/i.components*i.byteLength;case Sl:return r*e/i.components*i.byteLength;case is:return r*e*2/i.components*i.byteLength;case bl:return r*e*2/i.components*i.byteLength;case mu:return r*e*3/i.components*i.byteLength;case Jt:return r*e*4/i.components*i.byteLength;case wl:return r*e*4/i.components*i.byteLength;case Or:case Br:return Math.floor((r+3)/4)*Math.floor((e+3)/4)*8;case kr:case zr:return Math.floor((r+3)/4)*Math.floor((e+3)/4)*16;case yo:case So:return Math.max(r,16)*Math.max(e,8)/4;case vo:case Mo:return Math.max(r,8)*Math.max(e,8)/2;case bo:case wo:case Eo:case Ao:return Math.floor((r+3)/4)*Math.floor((e+3)/4)*8;case To:case Ro:case Co:return Math.floor((r+3)/4)*Math.floor((e+3)/4)*16;case Po:return Math.floor((r+3)/4)*Math.floor((e+3)/4)*16;case Io:return Math.floor((r+4)/5)*Math.floor((e+3)/4)*16;case Lo:return Math.floor((r+4)/5)*Math.floor((e+4)/5)*16;case Do:return Math.floor((r+5)/6)*Math.floor((e+4)/5)*16;case No:return Math.floor((r+5)/6)*Math.floor((e+5)/6)*16;case Fo:return Math.floor((r+7)/8)*Math.floor((e+4)/5)*16;case Uo:return Math.floor((r+7)/8)*Math.floor((e+5)/6)*16;case Oo:return Math.floor((r+7)/8)*Math.floor((e+7)/8)*16;case Bo:return Math.floor((r+9)/10)*Math.floor((e+4)/5)*16;case ko:return Math.floor((r+9)/10)*Math.floor((e+5)/6)*16;case zo:return Math.floor((r+9)/10)*Math.floor((e+7)/8)*16;case Go:return Math.floor((r+9)/10)*Math.floor((e+9)/10)*16;case Vo:return Math.floor((r+11)/12)*Math.floor((e+9)/10)*16;case Ho:return Math.floor((r+11)/12)*Math.floor((e+11)/12)*16;case Wo:case Xo:case qo:return Math.ceil(r/4)*Math.ceil(e/4)*16;case Yo:case $o:return Math.ceil(r/4)*Math.ceil(e/4)*8;case Ko:case jo:return Math.ceil(r/4)*Math.ceil(e/4)*16}throw new Error(`Unable to determine texture byte length for ${t} format.`)}function Rp(r){switch(r){case Yt:case hu:return{byteLength:1,components:1};case Vs:case uu:case $t:return{byteLength:2,components:1};case yl:case Ml:return{byteLength:2,components:4};case Pn:case vl:case an:return{byteLength:4,components:1};case du:case fu:return{byteLength:4,components:3}}throw new Error(`Unknown texture type ${r}.`)}typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:ul}}));typeof window<"u"&&(window.__THREE__?we("WARNING: Multiple instances of Three.js being imported."):window.__THREE__=ul);function Ou(){let r=null,e=!1,t=null,n=null;function i(s,a){t(s,a),n=r.requestAnimationFrame(i)}return{start:function(){e!==!0&&t!==null&&(n=r.requestAnimationFrame(i),e=!0)},stop:function(){r.cancelAnimationFrame(n),e=!1},setAnimationLoop:function(s){t=s},setContext:function(s){r=s}}}function Cp(r){const e=new WeakMap;function t(l,c){const u=l.array,f=l.usage,o=u.byteLength,h=r.createBuffer();r.bindBuffer(c,h),r.bufferData(c,u,f),l.onUploadCallback();let d;if(u instanceof Float32Array)d=r.FLOAT;else if(typeof Float16Array<"u"&&u instanceof Float16Array)d=r.HALF_FLOAT;else if(u instanceof Uint16Array)l.isFloat16BufferAttribute?d=r.HALF_FLOAT:d=r.UNSIGNED_SHORT;else if(u instanceof Int16Array)d=r.SHORT;else if(u instanceof Uint32Array)d=r.UNSIGNED_INT;else if(u instanceof Int32Array)d=r.INT;else if(u instanceof Int8Array)d=r.BYTE;else if(u instanceof Uint8Array)d=r.UNSIGNED_BYTE;else if(u instanceof Uint8ClampedArray)d=r.UNSIGNED_BYTE;else throw new Error("THREE.WebGLAttributes: Unsupported buffer data format: "+u);return{buffer:h,type:d,bytesPerElement:u.BYTES_PER_ELEMENT,version:l.version,size:o}}function n(l,c,u){const f=c.array,o=c.updateRanges;if(r.bindBuffer(u,l),o.length===0)r.bufferSubData(u,0,f);else{o.sort((d,p)=>d.start-p.start);let h=0;for(let d=1;d<o.length;d++){const p=o[h],_=o[d];_.start<=p.start+p.count+1?p.count=Math.max(p.count,_.start+_.count-p.start):(++h,o[h]=_)}o.length=h+1;for(let d=0,p=o.length;d<p;d++){const _=o[d];r.bufferSubData(u,_.start*f.BYTES_PER_ELEMENT,f,_.start,_.count)}c.clearUpdateRanges()}c.onUploadCallback()}function i(l){return l.isInterleavedBufferAttribute&&(l=l.data),e.get(l)}function s(l){l.isInterleavedBufferAttribute&&(l=l.data);const c=e.get(l);c&&(r.deleteBuffer(c.buffer),e.delete(l))}function a(l,c){if(l.isInterleavedBufferAttribute&&(l=l.data),l.isGLBufferAttribute){const f=e.get(l);(!f||f.version<l.version)&&e.set(l,{buffer:l.buffer,type:l.type,bytesPerElement:l.elementSize,version:l.version});return}const u=e.get(l);if(u===void 0)e.set(l,t(l,c));else if(u.version<l.version){if(u.size!==l.array.byteLength)throw new Error("THREE.WebGLAttributes: The size of the buffer attribute's array buffer does not match the original size. Resizing buffer attributes is not supported.");n(u.buffer,l,c),u.version=l.version}}return{get:i,remove:s,update:a}}var Pp=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Ip=`#ifdef USE_ALPHAHASH
	const float ALPHA_HASH_SCALE = 0.05;
	float hash2D( vec2 value ) {
		return fract( 1.0e4 * sin( 17.0 * value.x + 0.1 * value.y ) * ( 0.1 + abs( sin( 13.0 * value.y + value.x ) ) ) );
	}
	float hash3D( vec3 value ) {
		return hash2D( vec2( hash2D( value.xy ), value.z ) );
	}
	float getAlphaHashThreshold( vec3 position ) {
		float maxDeriv = max(
			length( dFdx( position.xyz ) ),
			length( dFdy( position.xyz ) )
		);
		float pixScale = 1.0 / ( ALPHA_HASH_SCALE * maxDeriv );
		vec2 pixScales = vec2(
			exp2( floor( log2( pixScale ) ) ),
			exp2( ceil( log2( pixScale ) ) )
		);
		vec2 alpha = vec2(
			hash3D( floor( pixScales.x * position.xyz ) ),
			hash3D( floor( pixScales.y * position.xyz ) )
		);
		float lerpFactor = fract( log2( pixScale ) );
		float x = ( 1.0 - lerpFactor ) * alpha.x + lerpFactor * alpha.y;
		float a = min( lerpFactor, 1.0 - lerpFactor );
		vec3 cases = vec3(
			x * x / ( 2.0 * a * ( 1.0 - a ) ),
			( x - 0.5 * a ) / ( 1.0 - a ),
			1.0 - ( ( 1.0 - x ) * ( 1.0 - x ) / ( 2.0 * a * ( 1.0 - a ) ) )
		);
		float threshold = ( x < ( 1.0 - a ) )
			? ( ( x < a ) ? cases.x : cases.y )
			: cases.z;
		return clamp( threshold , 1.0e-6, 1.0 );
	}
#endif`,Lp=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,Dp=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Np=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Fp=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Up=`#ifdef USE_AOMAP
	float ambientOcclusion = ( texture2D( aoMap, vAoMapUv ).r - 1.0 ) * aoMapIntensity + 1.0;
	reflectedLight.indirectDiffuse *= ambientOcclusion;
	#if defined( USE_CLEARCOAT ) 
		clearcoatSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_SHEEN ) 
		sheenSpecularIndirect *= ambientOcclusion;
	#endif
	#if defined( USE_ENVMAP ) && defined( STANDARD )
		float dotNV = saturate( dot( geometryNormal, geometryViewDir ) );
		reflectedLight.indirectSpecular *= computeSpecularOcclusion( dotNV, ambientOcclusion, material.roughness );
	#endif
#endif`,Op=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,Bp=`#ifdef USE_BATCHING
	#if ! defined( GL_ANGLE_multi_draw )
	#define gl_DrawID _gl_DrawID
	uniform int _gl_DrawID;
	#endif
	uniform highp sampler2D batchingTexture;
	uniform highp usampler2D batchingIdTexture;
	mat4 getBatchingMatrix( const in float i ) {
		int size = textureSize( batchingTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( batchingTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( batchingTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( batchingTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( batchingTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
	float getIndirectIndex( const in int i ) {
		int size = textureSize( batchingIdTexture, 0 ).x;
		int x = i % size;
		int y = i / size;
		return float( texelFetch( batchingIdTexture, ivec2( x, y ), 0 ).r );
	}
#endif
#ifdef USE_BATCHING_COLOR
	uniform sampler2D batchingColorTexture;
	vec4 getBatchingColor( const in float i ) {
		int size = textureSize( batchingColorTexture, 0 ).x;
		int j = int( i );
		int x = j % size;
		int y = j / size;
		return texelFetch( batchingColorTexture, ivec2( x, y ), 0 );
	}
#endif`,kp=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,zp=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Gp=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Vp=`float G_BlinnPhong_Implicit( ) {
	return 0.25;
}
float D_BlinnPhong( const in float shininess, const in float dotNH ) {
	return RECIPROCAL_PI * ( shininess * 0.5 + 1.0 ) * pow( dotNH, shininess );
}
vec3 BRDF_BlinnPhong( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in vec3 specularColor, const in float shininess ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( specularColor, 1.0, dotVH );
	float G = G_BlinnPhong_Implicit( );
	float D = D_BlinnPhong( shininess, dotNH );
	return F * ( G * D );
} // validated`,Hp=`#ifdef USE_IRIDESCENCE
	const mat3 XYZ_TO_REC709 = mat3(
		 3.2404542, -0.9692660,  0.0556434,
		-1.5371385,  1.8760108, -0.2040259,
		-0.4985314,  0.0415560,  1.0572252
	);
	vec3 Fresnel0ToIor( vec3 fresnel0 ) {
		vec3 sqrtF0 = sqrt( fresnel0 );
		return ( vec3( 1.0 ) + sqrtF0 ) / ( vec3( 1.0 ) - sqrtF0 );
	}
	vec3 IorToFresnel0( vec3 transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - vec3( incidentIor ) ) / ( transmittedIor + vec3( incidentIor ) ) );
	}
	float IorToFresnel0( float transmittedIor, float incidentIor ) {
		return pow2( ( transmittedIor - incidentIor ) / ( transmittedIor + incidentIor ));
	}
	vec3 evalSensitivity( float OPD, vec3 shift ) {
		float phase = 2.0 * PI * OPD * 1.0e-9;
		vec3 val = vec3( 5.4856e-13, 4.4201e-13, 5.2481e-13 );
		vec3 pos = vec3( 1.6810e+06, 1.7953e+06, 2.2084e+06 );
		vec3 var = vec3( 4.3278e+09, 9.3046e+09, 6.6121e+09 );
		vec3 xyz = val * sqrt( 2.0 * PI * var ) * cos( pos * phase + shift ) * exp( - pow2( phase ) * var );
		xyz.x += 9.7470e-14 * sqrt( 2.0 * PI * 4.5282e+09 ) * cos( 2.2399e+06 * phase + shift[ 0 ] ) * exp( - 4.5282e+09 * pow2( phase ) );
		xyz /= 1.0685e-7;
		vec3 rgb = XYZ_TO_REC709 * xyz;
		return rgb;
	}
	vec3 evalIridescence( float outsideIOR, float eta2, float cosTheta1, float thinFilmThickness, vec3 baseF0 ) {
		vec3 I;
		float iridescenceIOR = mix( outsideIOR, eta2, smoothstep( 0.0, 0.03, thinFilmThickness ) );
		float sinTheta2Sq = pow2( outsideIOR / iridescenceIOR ) * ( 1.0 - pow2( cosTheta1 ) );
		float cosTheta2Sq = 1.0 - sinTheta2Sq;
		if ( cosTheta2Sq < 0.0 ) {
			return vec3( 1.0 );
		}
		float cosTheta2 = sqrt( cosTheta2Sq );
		float R0 = IorToFresnel0( iridescenceIOR, outsideIOR );
		float R12 = F_Schlick( R0, 1.0, cosTheta1 );
		float T121 = 1.0 - R12;
		float phi12 = 0.0;
		if ( iridescenceIOR < outsideIOR ) phi12 = PI;
		float phi21 = PI - phi12;
		vec3 baseIOR = Fresnel0ToIor( clamp( baseF0, 0.0, 0.9999 ) );		vec3 R1 = IorToFresnel0( baseIOR, iridescenceIOR );
		vec3 R23 = F_Schlick( R1, 1.0, cosTheta2 );
		vec3 phi23 = vec3( 0.0 );
		if ( baseIOR[ 0 ] < iridescenceIOR ) phi23[ 0 ] = PI;
		if ( baseIOR[ 1 ] < iridescenceIOR ) phi23[ 1 ] = PI;
		if ( baseIOR[ 2 ] < iridescenceIOR ) phi23[ 2 ] = PI;
		float OPD = 2.0 * iridescenceIOR * thinFilmThickness * cosTheta2;
		vec3 phi = vec3( phi21 ) + phi23;
		vec3 R123 = clamp( R12 * R23, 1e-5, 0.9999 );
		vec3 r123 = sqrt( R123 );
		vec3 Rs = pow2( T121 ) * R23 / ( vec3( 1.0 ) - R123 );
		vec3 C0 = R12 + Rs;
		I = C0;
		vec3 Cm = Rs - T121;
		for ( int m = 1; m <= 2; ++ m ) {
			Cm *= r123;
			vec3 Sm = 2.0 * evalSensitivity( float( m ) * OPD, float( m ) * phi );
			I += Cm * Sm;
		}
		return max( I, vec3( 0.0 ) );
	}
#endif`,Wp=`#ifdef USE_BUMPMAP
	uniform sampler2D bumpMap;
	uniform float bumpScale;
	vec2 dHdxy_fwd() {
		vec2 dSTdx = dFdx( vBumpMapUv );
		vec2 dSTdy = dFdy( vBumpMapUv );
		float Hll = bumpScale * texture2D( bumpMap, vBumpMapUv ).x;
		float dBx = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdx ).x - Hll;
		float dBy = bumpScale * texture2D( bumpMap, vBumpMapUv + dSTdy ).x - Hll;
		return vec2( dBx, dBy );
	}
	vec3 perturbNormalArb( vec3 surf_pos, vec3 surf_norm, vec2 dHdxy, float faceDirection ) {
		vec3 vSigmaX = normalize( dFdx( surf_pos.xyz ) );
		vec3 vSigmaY = normalize( dFdy( surf_pos.xyz ) );
		vec3 vN = surf_norm;
		vec3 R1 = cross( vSigmaY, vN );
		vec3 R2 = cross( vN, vSigmaX );
		float fDet = dot( vSigmaX, R1 ) * faceDirection;
		vec3 vGrad = sign( fDet ) * ( dHdxy.x * R1 + dHdxy.y * R2 );
		return normalize( abs( fDet ) * surf_norm - vGrad );
	}
#endif`,Xp=`#if NUM_CLIPPING_PLANES > 0
	vec4 plane;
	#ifdef ALPHA_TO_COVERAGE
		float distanceToPlane, distanceGradient;
		float clipOpacity = 1.0;
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
			distanceGradient = fwidth( distanceToPlane ) / 2.0;
			clipOpacity *= smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			if ( clipOpacity == 0.0 ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			float unionClipOpacity = 1.0;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				distanceToPlane = - dot( vClipPosition, plane.xyz ) + plane.w;
				distanceGradient = fwidth( distanceToPlane ) / 2.0;
				unionClipOpacity *= 1.0 - smoothstep( - distanceGradient, distanceGradient, distanceToPlane );
			}
			#pragma unroll_loop_end
			clipOpacity *= 1.0 - unionClipOpacity;
		#endif
		diffuseColor.a *= clipOpacity;
		if ( diffuseColor.a == 0.0 ) discard;
	#else
		#pragma unroll_loop_start
		for ( int i = 0; i < UNION_CLIPPING_PLANES; i ++ ) {
			plane = clippingPlanes[ i ];
			if ( dot( vClipPosition, plane.xyz ) > plane.w ) discard;
		}
		#pragma unroll_loop_end
		#if UNION_CLIPPING_PLANES < NUM_CLIPPING_PLANES
			bool clipped = true;
			#pragma unroll_loop_start
			for ( int i = UNION_CLIPPING_PLANES; i < NUM_CLIPPING_PLANES; i ++ ) {
				plane = clippingPlanes[ i ];
				clipped = ( dot( vClipPosition, plane.xyz ) > plane.w ) && clipped;
			}
			#pragma unroll_loop_end
			if ( clipped ) discard;
		#endif
	#endif
#endif`,qp=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Yp=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,$p=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Kp=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,jp=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,Zp=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,Qp=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	vColor = vec4( 1.0 );
#endif
#ifdef USE_COLOR_ALPHA
	vColor *= color;
#elif defined( USE_COLOR )
	vColor.rgb *= color;
#endif
#ifdef USE_INSTANCING_COLOR
	vColor.rgb *= instanceColor.rgb;
#endif
#ifdef USE_BATCHING_COLOR
	vColor *= getBatchingColor( getIndirectIndex( gl_DrawID ) );
#endif`,Jp=`#define PI 3.141592653589793
#define PI2 6.283185307179586
#define PI_HALF 1.5707963267948966
#define RECIPROCAL_PI 0.3183098861837907
#define RECIPROCAL_PI2 0.15915494309189535
#define EPSILON 1e-6
#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
#define whiteComplement( a ) ( 1.0 - saturate( a ) )
float pow2( const in float x ) { return x*x; }
vec3 pow2( const in vec3 x ) { return x*x; }
float pow3( const in float x ) { return x*x*x; }
float pow4( const in float x ) { float x2 = x*x; return x2*x2; }
float max3( const in vec3 v ) { return max( max( v.x, v.y ), v.z ); }
float average( const in vec3 v ) { return dot( v, vec3( 0.3333333 ) ); }
highp float rand( const in vec2 uv ) {
	const highp float a = 12.9898, b = 78.233, c = 43758.5453;
	highp float dt = dot( uv.xy, vec2( a,b ) ), sn = mod( dt, PI );
	return fract( sin( sn ) * c );
}
#ifdef HIGH_PRECISION
	float precisionSafeLength( vec3 v ) { return length( v ); }
#else
	float precisionSafeLength( vec3 v ) {
		float maxComponent = max3( abs( v ) );
		return length( v / maxComponent ) * maxComponent;
	}
#endif
struct IncidentLight {
	vec3 color;
	vec3 direction;
	bool visible;
};
struct ReflectedLight {
	vec3 directDiffuse;
	vec3 directSpecular;
	vec3 indirectDiffuse;
	vec3 indirectSpecular;
};
#ifdef USE_ALPHAHASH
	varying vec3 vPosition;
#endif
vec3 transformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );
}
vec3 inverseTransformDirection( in vec3 dir, in mat4 matrix ) {
	return normalize( ( vec4( dir, 0.0 ) * matrix ).xyz );
}
bool isPerspectiveMatrix( mat4 m ) {
	return m[ 2 ][ 3 ] == - 1.0;
}
vec2 equirectUv( in vec3 dir ) {
	float u = atan( dir.z, dir.x ) * RECIPROCAL_PI2 + 0.5;
	float v = asin( clamp( dir.y, - 1.0, 1.0 ) ) * RECIPROCAL_PI + 0.5;
	return vec2( u, v );
}
vec3 BRDF_Lambert( const in vec3 diffuseColor ) {
	return RECIPROCAL_PI * diffuseColor;
}
vec3 F_Schlick( const in vec3 f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
}
float F_Schlick( const in float f0, const in float f90, const in float dotVH ) {
	float fresnel = exp2( ( - 5.55473 * dotVH - 6.98316 ) * dotVH );
	return f0 * ( 1.0 - fresnel ) + ( f90 * fresnel );
} // validated`,em=`#ifdef ENVMAP_TYPE_CUBE_UV
	#define cubeUV_minMipLevel 4.0
	#define cubeUV_minTileSize 16.0
	float getFace( vec3 direction ) {
		vec3 absDirection = abs( direction );
		float face = - 1.0;
		if ( absDirection.x > absDirection.z ) {
			if ( absDirection.x > absDirection.y )
				face = direction.x > 0.0 ? 0.0 : 3.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		} else {
			if ( absDirection.z > absDirection.y )
				face = direction.z > 0.0 ? 2.0 : 5.0;
			else
				face = direction.y > 0.0 ? 1.0 : 4.0;
		}
		return face;
	}
	vec2 getUV( vec3 direction, float face ) {
		vec2 uv;
		if ( face == 0.0 ) {
			uv = vec2( direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 1.0 ) {
			uv = vec2( - direction.x, - direction.z ) / abs( direction.y );
		} else if ( face == 2.0 ) {
			uv = vec2( - direction.x, direction.y ) / abs( direction.z );
		} else if ( face == 3.0 ) {
			uv = vec2( - direction.z, direction.y ) / abs( direction.x );
		} else if ( face == 4.0 ) {
			uv = vec2( - direction.x, direction.z ) / abs( direction.y );
		} else {
			uv = vec2( direction.x, direction.y ) / abs( direction.z );
		}
		return 0.5 * ( uv + 1.0 );
	}
	vec3 bilinearCubeUV( sampler2D envMap, vec3 direction, float mipInt ) {
		float face = getFace( direction );
		float filterInt = max( cubeUV_minMipLevel - mipInt, 0.0 );
		mipInt = max( mipInt, cubeUV_minMipLevel );
		float faceSize = exp2( mipInt );
		highp vec2 uv = getUV( direction, face ) * ( faceSize - 2.0 ) + 1.0;
		if ( face > 2.0 ) {
			uv.y += faceSize;
			face -= 3.0;
		}
		uv.x += face * faceSize;
		uv.x += filterInt * 3.0 * cubeUV_minTileSize;
		uv.y += 4.0 * ( exp2( CUBEUV_MAX_MIP ) - faceSize );
		uv.x *= CUBEUV_TEXEL_WIDTH;
		uv.y *= CUBEUV_TEXEL_HEIGHT;
		#ifdef texture2DGradEXT
			return texture2DGradEXT( envMap, uv, vec2( 0.0 ), vec2( 0.0 ) ).rgb;
		#else
			return texture2D( envMap, uv ).rgb;
		#endif
	}
	#define cubeUV_r0 1.0
	#define cubeUV_m0 - 2.0
	#define cubeUV_r1 0.8
	#define cubeUV_m1 - 1.0
	#define cubeUV_r4 0.4
	#define cubeUV_m4 2.0
	#define cubeUV_r5 0.305
	#define cubeUV_m5 3.0
	#define cubeUV_r6 0.21
	#define cubeUV_m6 4.0
	float roughnessToMip( float roughness ) {
		float mip = 0.0;
		if ( roughness >= cubeUV_r1 ) {
			mip = ( cubeUV_r0 - roughness ) * ( cubeUV_m1 - cubeUV_m0 ) / ( cubeUV_r0 - cubeUV_r1 ) + cubeUV_m0;
		} else if ( roughness >= cubeUV_r4 ) {
			mip = ( cubeUV_r1 - roughness ) * ( cubeUV_m4 - cubeUV_m1 ) / ( cubeUV_r1 - cubeUV_r4 ) + cubeUV_m1;
		} else if ( roughness >= cubeUV_r5 ) {
			mip = ( cubeUV_r4 - roughness ) * ( cubeUV_m5 - cubeUV_m4 ) / ( cubeUV_r4 - cubeUV_r5 ) + cubeUV_m4;
		} else if ( roughness >= cubeUV_r6 ) {
			mip = ( cubeUV_r5 - roughness ) * ( cubeUV_m6 - cubeUV_m5 ) / ( cubeUV_r5 - cubeUV_r6 ) + cubeUV_m5;
		} else {
			mip = - 2.0 * log2( 1.16 * roughness );		}
		return mip;
	}
	vec4 textureCubeUV( sampler2D envMap, vec3 sampleDir, float roughness ) {
		float mip = clamp( roughnessToMip( roughness ), cubeUV_m0, CUBEUV_MAX_MIP );
		float mipF = fract( mip );
		float mipInt = floor( mip );
		vec3 color0 = bilinearCubeUV( envMap, sampleDir, mipInt );
		if ( mipF == 0.0 ) {
			return vec4( color0, 1.0 );
		} else {
			vec3 color1 = bilinearCubeUV( envMap, sampleDir, mipInt + 1.0 );
			return vec4( mix( color0, color1, mipF ), 1.0 );
		}
	}
#endif`,tm=`vec3 transformedNormal = objectNormal;
#ifdef USE_TANGENT
	vec3 transformedTangent = objectTangent;
#endif
#ifdef USE_BATCHING
	mat3 bm = mat3( batchingMatrix );
	transformedNormal /= vec3( dot( bm[ 0 ], bm[ 0 ] ), dot( bm[ 1 ], bm[ 1 ] ), dot( bm[ 2 ], bm[ 2 ] ) );
	transformedNormal = bm * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = bm * transformedTangent;
	#endif
#endif
#ifdef USE_INSTANCING
	mat3 im = mat3( instanceMatrix );
	transformedNormal /= vec3( dot( im[ 0 ], im[ 0 ] ), dot( im[ 1 ], im[ 1 ] ), dot( im[ 2 ], im[ 2 ] ) );
	transformedNormal = im * transformedNormal;
	#ifdef USE_TANGENT
		transformedTangent = im * transformedTangent;
	#endif
#endif
transformedNormal = normalMatrix * transformedNormal;
#ifdef FLIP_SIDED
	transformedNormal = - transformedNormal;
#endif
#ifdef USE_TANGENT
	transformedTangent = ( modelViewMatrix * vec4( transformedTangent, 0.0 ) ).xyz;
	#ifdef FLIP_SIDED
		transformedTangent = - transformedTangent;
	#endif
#endif`,nm=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,im=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,sm=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,rm=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,am="gl_FragColor = linearToOutputTexel( gl_FragColor );",om=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,lm=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vec3 cameraToFrag;
		if ( isOrthographic ) {
			cameraToFrag = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToFrag = normalize( vWorldPosition - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vec3 reflectVec = reflect( cameraToFrag, worldNormal );
		#else
			vec3 reflectVec = refract( cameraToFrag, worldNormal, refractionRatio );
		#endif
	#else
		vec3 reflectVec = vReflect;
	#endif
	#ifdef ENVMAP_TYPE_CUBE
		vec4 envColor = textureCube( envMap, envMapRotation * vec3( flipEnvMap * reflectVec.x, reflectVec.yz ) );
		#ifdef ENVMAP_BLENDING_MULTIPLY
			outgoingLight = mix( outgoingLight, outgoingLight * envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_MIX )
			outgoingLight = mix( outgoingLight, envColor.xyz, specularStrength * reflectivity );
		#elif defined( ENVMAP_BLENDING_ADD )
			outgoingLight += envColor.xyz * specularStrength * reflectivity;
		#endif
	#endif
#endif`,cm=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform float flipEnvMap;
	uniform mat3 envMapRotation;
	#ifdef ENVMAP_TYPE_CUBE
		uniform samplerCube envMap;
	#else
		uniform sampler2D envMap;
	#endif
#endif`,hm=`#ifdef USE_ENVMAP
	uniform float reflectivity;
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		varying vec3 vWorldPosition;
		uniform float refractionRatio;
	#else
		varying vec3 vReflect;
	#endif
#endif`,um=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,dm=`#ifdef USE_ENVMAP
	#ifdef ENV_WORLDPOS
		vWorldPosition = worldPosition.xyz;
	#else
		vec3 cameraToVertex;
		if ( isOrthographic ) {
			cameraToVertex = normalize( vec3( - viewMatrix[ 0 ][ 2 ], - viewMatrix[ 1 ][ 2 ], - viewMatrix[ 2 ][ 2 ] ) );
		} else {
			cameraToVertex = normalize( worldPosition.xyz - cameraPosition );
		}
		vec3 worldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
		#ifdef ENVMAP_MODE_REFLECTION
			vReflect = reflect( cameraToVertex, worldNormal );
		#else
			vReflect = refract( cameraToVertex, worldNormal, refractionRatio );
		#endif
	#endif
#endif`,fm=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,pm=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,mm=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,gm=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,_m=`#ifdef USE_GRADIENTMAP
	uniform sampler2D gradientMap;
#endif
vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
	float dotNL = dot( normal, lightDirection );
	vec2 coord = vec2( dotNL * 0.5 + 0.5, 0.0 );
	#ifdef USE_GRADIENTMAP
		return vec3( texture2D( gradientMap, coord ).r );
	#else
		vec2 fw = fwidth( coord ) * 0.5;
		return mix( vec3( 0.7 ), vec3( 1.0 ), smoothstep( 0.7 - fw.x, 0.7 + fw.x, coord.x ) );
	#endif
}`,xm=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,vm=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,ym=`varying vec3 vViewPosition;
struct LambertMaterial {
	vec3 diffuseColor;
	float specularStrength;
};
void RE_Direct_Lambert( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Lambert( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in LambertMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Lambert
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Mm=`uniform bool receiveShadow;
uniform vec3 ambientLightColor;
#if defined( USE_LIGHT_PROBES )
	uniform vec3 lightProbe[ 9 ];
#endif
vec3 shGetIrradianceAt( in vec3 normal, in vec3 shCoefficients[ 9 ] ) {
	float x = normal.x, y = normal.y, z = normal.z;
	vec3 result = shCoefficients[ 0 ] * 0.886227;
	result += shCoefficients[ 1 ] * 2.0 * 0.511664 * y;
	result += shCoefficients[ 2 ] * 2.0 * 0.511664 * z;
	result += shCoefficients[ 3 ] * 2.0 * 0.511664 * x;
	result += shCoefficients[ 4 ] * 2.0 * 0.429043 * x * y;
	result += shCoefficients[ 5 ] * 2.0 * 0.429043 * y * z;
	result += shCoefficients[ 6 ] * ( 0.743125 * z * z - 0.247708 );
	result += shCoefficients[ 7 ] * 2.0 * 0.429043 * x * z;
	result += shCoefficients[ 8 ] * 0.429043 * ( x * x - y * y );
	return result;
}
vec3 getLightProbeIrradiance( const in vec3 lightProbe[ 9 ], const in vec3 normal ) {
	vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
	vec3 irradiance = shGetIrradianceAt( worldNormal, lightProbe );
	return irradiance;
}
vec3 getAmbientLightIrradiance( const in vec3 ambientLightColor ) {
	vec3 irradiance = ambientLightColor;
	return irradiance;
}
float getDistanceAttenuation( const in float lightDistance, const in float cutoffDistance, const in float decayExponent ) {
	float distanceFalloff = 1.0 / max( pow( lightDistance, decayExponent ), 0.01 );
	if ( cutoffDistance > 0.0 ) {
		distanceFalloff *= pow2( saturate( 1.0 - pow4( lightDistance / cutoffDistance ) ) );
	}
	return distanceFalloff;
}
float getSpotAttenuation( const in float coneCosine, const in float penumbraCosine, const in float angleCosine ) {
	return smoothstep( coneCosine, penumbraCosine, angleCosine );
}
#if NUM_DIR_LIGHTS > 0
	struct DirectionalLight {
		vec3 direction;
		vec3 color;
	};
	uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
	void getDirectionalLightInfo( const in DirectionalLight directionalLight, out IncidentLight light ) {
		light.color = directionalLight.color;
		light.direction = directionalLight.direction;
		light.visible = true;
	}
#endif
#if NUM_POINT_LIGHTS > 0
	struct PointLight {
		vec3 position;
		vec3 color;
		float distance;
		float decay;
	};
	uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
	void getPointLightInfo( const in PointLight pointLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = pointLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float lightDistance = length( lVector );
		light.color = pointLight.color;
		light.color *= getDistanceAttenuation( lightDistance, pointLight.distance, pointLight.decay );
		light.visible = ( light.color != vec3( 0.0 ) );
	}
#endif
#if NUM_SPOT_LIGHTS > 0
	struct SpotLight {
		vec3 position;
		vec3 direction;
		vec3 color;
		float distance;
		float decay;
		float coneCos;
		float penumbraCos;
	};
	uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 lVector = spotLight.position - geometryPosition;
		light.direction = normalize( lVector );
		float angleCos = dot( light.direction, spotLight.direction );
		float spotAttenuation = getSpotAttenuation( spotLight.coneCos, spotLight.penumbraCos, angleCos );
		if ( spotAttenuation > 0.0 ) {
			float lightDistance = length( lVector );
			light.color = spotLight.color * spotAttenuation;
			light.color *= getDistanceAttenuation( lightDistance, spotLight.distance, spotLight.decay );
			light.visible = ( light.color != vec3( 0.0 ) );
		} else {
			light.color = vec3( 0.0 );
			light.visible = false;
		}
	}
#endif
#if NUM_RECT_AREA_LIGHTS > 0
	struct RectAreaLight {
		vec3 color;
		vec3 position;
		vec3 halfWidth;
		vec3 halfHeight;
	};
	uniform sampler2D ltc_1;	uniform sampler2D ltc_2;
	uniform RectAreaLight rectAreaLights[ NUM_RECT_AREA_LIGHTS ];
#endif
#if NUM_HEMI_LIGHTS > 0
	struct HemisphereLight {
		vec3 direction;
		vec3 skyColor;
		vec3 groundColor;
	};
	uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
	vec3 getHemisphereLightIrradiance( const in HemisphereLight hemiLight, const in vec3 normal ) {
		float dotNL = dot( normal, hemiLight.direction );
		float hemiDiffuseWeight = 0.5 * dotNL + 0.5;
		vec3 irradiance = mix( hemiLight.groundColor, hemiLight.skyColor, hemiDiffuseWeight );
		return irradiance;
	}
#endif`,Sm=`#ifdef USE_ENVMAP
	vec3 getIBLIrradiance( const in vec3 normal ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 worldNormal = inverseTransformDirection( normal, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );
			return PI * envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	vec3 getIBLRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness ) {
		#ifdef ENVMAP_TYPE_CUBE_UV
			vec3 reflectVec = reflect( - viewDir, normal );
			reflectVec = normalize( mix( reflectVec, normal, pow4( roughness ) ) );
			reflectVec = inverseTransformDirection( reflectVec, viewMatrix );
			vec4 envMapColor = textureCubeUV( envMap, envMapRotation * reflectVec, roughness );
			return envMapColor.rgb * envMapIntensity;
		#else
			return vec3( 0.0 );
		#endif
	}
	#ifdef USE_ANISOTROPY
		vec3 getIBLAnisotropyRadiance( const in vec3 viewDir, const in vec3 normal, const in float roughness, const in vec3 bitangent, const in float anisotropy ) {
			#ifdef ENVMAP_TYPE_CUBE_UV
				vec3 bentNormal = cross( bitangent, viewDir );
				bentNormal = normalize( cross( bentNormal, bitangent ) );
				bentNormal = normalize( mix( bentNormal, normal, pow2( pow2( 1.0 - anisotropy * ( 1.0 - roughness ) ) ) ) );
				return getIBLRadiance( viewDir, bentNormal, roughness );
			#else
				return vec3( 0.0 );
			#endif
		}
	#endif
#endif`,bm=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,wm=`varying vec3 vViewPosition;
struct ToonMaterial {
	vec3 diffuseColor;
};
void RE_Direct_Toon( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 irradiance = getGradientIrradiance( geometryNormal, directLight.direction ) * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
void RE_IndirectDiffuse_Toon( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in ToonMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_Toon
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Tm=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Em=`varying vec3 vViewPosition;
struct BlinnPhongMaterial {
	vec3 diffuseColor;
	vec3 specularColor;
	float specularShininess;
	float specularStrength;
};
void RE_Direct_BlinnPhong( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
	reflectedLight.directSpecular += irradiance * BRDF_BlinnPhong( directLight.direction, geometryViewDir, geometryNormal, material.specularColor, material.specularShininess ) * material.specularStrength;
}
void RE_IndirectDiffuse_BlinnPhong( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in BlinnPhongMaterial material, inout ReflectedLight reflectedLight ) {
	reflectedLight.indirectDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );
}
#define RE_Direct				RE_Direct_BlinnPhong
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Am=`PhysicalMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.diffuseContribution = diffuseColor.rgb * ( 1.0 - metalnessFactor );
material.metalness = metalnessFactor;
vec3 dxy = max( abs( dFdx( nonPerturbedNormal ) ), abs( dFdy( nonPerturbedNormal ) ) );
float geometryRoughness = max( max( dxy.x, dxy.y ), dxy.z );
material.roughness = max( roughnessFactor, 0.0525 );material.roughness += geometryRoughness;
material.roughness = min( material.roughness, 1.0 );
#ifdef IOR
	material.ior = ior;
	#ifdef USE_SPECULAR
		float specularIntensityFactor = specularIntensity;
		vec3 specularColorFactor = specularColor;
		#ifdef USE_SPECULAR_COLORMAP
			specularColorFactor *= texture2D( specularColorMap, vSpecularColorMapUv ).rgb;
		#endif
		#ifdef USE_SPECULAR_INTENSITYMAP
			specularIntensityFactor *= texture2D( specularIntensityMap, vSpecularIntensityMapUv ).a;
		#endif
		material.specularF90 = mix( specularIntensityFactor, 1.0, metalnessFactor );
	#else
		float specularIntensityFactor = 1.0;
		vec3 specularColorFactor = vec3( 1.0 );
		material.specularF90 = 1.0;
	#endif
	material.specularColor = min( pow2( ( material.ior - 1.0 ) / ( material.ior + 1.0 ) ) * specularColorFactor, vec3( 1.0 ) ) * specularIntensityFactor;
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
#else
	material.specularColor = vec3( 0.04 );
	material.specularColorBlended = mix( material.specularColor, diffuseColor.rgb, metalnessFactor );
	material.specularF90 = 1.0;
#endif
#ifdef USE_CLEARCOAT
	material.clearcoat = clearcoat;
	material.clearcoatRoughness = clearcoatRoughness;
	material.clearcoatF0 = vec3( 0.04 );
	material.clearcoatF90 = 1.0;
	#ifdef USE_CLEARCOATMAP
		material.clearcoat *= texture2D( clearcoatMap, vClearcoatMapUv ).x;
	#endif
	#ifdef USE_CLEARCOAT_ROUGHNESSMAP
		material.clearcoatRoughness *= texture2D( clearcoatRoughnessMap, vClearcoatRoughnessMapUv ).y;
	#endif
	material.clearcoat = saturate( material.clearcoat );	material.clearcoatRoughness = max( material.clearcoatRoughness, 0.0525 );
	material.clearcoatRoughness += geometryRoughness;
	material.clearcoatRoughness = min( material.clearcoatRoughness, 1.0 );
#endif
#ifdef USE_DISPERSION
	material.dispersion = dispersion;
#endif
#ifdef USE_IRIDESCENCE
	material.iridescence = iridescence;
	material.iridescenceIOR = iridescenceIOR;
	#ifdef USE_IRIDESCENCEMAP
		material.iridescence *= texture2D( iridescenceMap, vIridescenceMapUv ).r;
	#endif
	#ifdef USE_IRIDESCENCE_THICKNESSMAP
		material.iridescenceThickness = (iridescenceThicknessMaximum - iridescenceThicknessMinimum) * texture2D( iridescenceThicknessMap, vIridescenceThicknessMapUv ).g + iridescenceThicknessMinimum;
	#else
		material.iridescenceThickness = iridescenceThicknessMaximum;
	#endif
#endif
#ifdef USE_SHEEN
	material.sheenColor = sheenColor;
	#ifdef USE_SHEEN_COLORMAP
		material.sheenColor *= texture2D( sheenColorMap, vSheenColorMapUv ).rgb;
	#endif
	material.sheenRoughness = clamp( sheenRoughness, 0.0001, 1.0 );
	#ifdef USE_SHEEN_ROUGHNESSMAP
		material.sheenRoughness *= texture2D( sheenRoughnessMap, vSheenRoughnessMapUv ).a;
	#endif
#endif
#ifdef USE_ANISOTROPY
	#ifdef USE_ANISOTROPYMAP
		mat2 anisotropyMat = mat2( anisotropyVector.x, anisotropyVector.y, - anisotropyVector.y, anisotropyVector.x );
		vec3 anisotropyPolar = texture2D( anisotropyMap, vAnisotropyMapUv ).rgb;
		vec2 anisotropyV = anisotropyMat * normalize( 2.0 * anisotropyPolar.rg - vec2( 1.0 ) ) * anisotropyPolar.b;
	#else
		vec2 anisotropyV = anisotropyVector;
	#endif
	material.anisotropy = length( anisotropyV );
	if( material.anisotropy == 0.0 ) {
		anisotropyV = vec2( 1.0, 0.0 );
	} else {
		anisotropyV /= material.anisotropy;
		material.anisotropy = saturate( material.anisotropy );
	}
	material.alphaT = mix( pow2( material.roughness ), 1.0, pow2( material.anisotropy ) );
	material.anisotropyT = tbn[ 0 ] * anisotropyV.x + tbn[ 1 ] * anisotropyV.y;
	material.anisotropyB = tbn[ 1 ] * anisotropyV.x - tbn[ 0 ] * anisotropyV.y;
#endif`,Rm=`uniform sampler2D dfgLUT;
struct PhysicalMaterial {
	vec3 diffuseColor;
	vec3 diffuseContribution;
	vec3 specularColor;
	vec3 specularColorBlended;
	float roughness;
	float metalness;
	float specularF90;
	float dispersion;
	#ifdef USE_CLEARCOAT
		float clearcoat;
		float clearcoatRoughness;
		vec3 clearcoatF0;
		float clearcoatF90;
	#endif
	#ifdef USE_IRIDESCENCE
		float iridescence;
		float iridescenceIOR;
		float iridescenceThickness;
		vec3 iridescenceFresnel;
		vec3 iridescenceF0;
		vec3 iridescenceFresnelDielectric;
		vec3 iridescenceFresnelMetallic;
	#endif
	#ifdef USE_SHEEN
		vec3 sheenColor;
		float sheenRoughness;
	#endif
	#ifdef IOR
		float ior;
	#endif
	#ifdef USE_TRANSMISSION
		float transmission;
		float transmissionAlpha;
		float thickness;
		float attenuationDistance;
		vec3 attenuationColor;
	#endif
	#ifdef USE_ANISOTROPY
		float anisotropy;
		float alphaT;
		vec3 anisotropyT;
		vec3 anisotropyB;
	#endif
};
vec3 clearcoatSpecularDirect = vec3( 0.0 );
vec3 clearcoatSpecularIndirect = vec3( 0.0 );
vec3 sheenSpecularDirect = vec3( 0.0 );
vec3 sheenSpecularIndirect = vec3(0.0 );
vec3 Schlick_to_F0( const in vec3 f, const in float f90, const in float dotVH ) {
    float x = clamp( 1.0 - dotVH, 0.0, 1.0 );
    float x2 = x * x;
    float x5 = clamp( x * x2 * x2, 0.0, 0.9999 );
    return ( f - vec3( f90 ) * x5 ) / ( 1.0 - x5 );
}
float V_GGX_SmithCorrelated( const in float alpha, const in float dotNL, const in float dotNV ) {
	float a2 = pow2( alpha );
	float gv = dotNL * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNV ) );
	float gl = dotNV * sqrt( a2 + ( 1.0 - a2 ) * pow2( dotNL ) );
	return 0.5 / max( gv + gl, EPSILON );
}
float D_GGX( const in float alpha, const in float dotNH ) {
	float a2 = pow2( alpha );
	float denom = pow2( dotNH ) * ( a2 - 1.0 ) + 1.0;
	return RECIPROCAL_PI * a2 / pow2( denom );
}
#ifdef USE_ANISOTROPY
	float V_GGX_SmithCorrelated_Anisotropic( const in float alphaT, const in float alphaB, const in float dotTV, const in float dotBV, const in float dotTL, const in float dotBL, const in float dotNV, const in float dotNL ) {
		float gv = dotNL * length( vec3( alphaT * dotTV, alphaB * dotBV, dotNV ) );
		float gl = dotNV * length( vec3( alphaT * dotTL, alphaB * dotBL, dotNL ) );
		float v = 0.5 / ( gv + gl );
		return v;
	}
	float D_GGX_Anisotropic( const in float alphaT, const in float alphaB, const in float dotNH, const in float dotTH, const in float dotBH ) {
		float a2 = alphaT * alphaB;
		highp vec3 v = vec3( alphaB * dotTH, alphaT * dotBH, a2 * dotNH );
		highp float v2 = dot( v, v );
		float w2 = a2 / v2;
		return RECIPROCAL_PI * a2 * pow2 ( w2 );
	}
#endif
#ifdef USE_CLEARCOAT
	vec3 BRDF_GGX_Clearcoat( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material) {
		vec3 f0 = material.clearcoatF0;
		float f90 = material.clearcoatF90;
		float roughness = material.clearcoatRoughness;
		float alpha = pow2( roughness );
		vec3 halfDir = normalize( lightDir + viewDir );
		float dotNL = saturate( dot( normal, lightDir ) );
		float dotNV = saturate( dot( normal, viewDir ) );
		float dotNH = saturate( dot( normal, halfDir ) );
		float dotVH = saturate( dot( viewDir, halfDir ) );
		vec3 F = F_Schlick( f0, f90, dotVH );
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
		return F * ( V * D );
	}
#endif
vec3 BRDF_GGX( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 f0 = material.specularColorBlended;
	float f90 = material.specularF90;
	float roughness = material.roughness;
	float alpha = pow2( roughness );
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float dotVH = saturate( dot( viewDir, halfDir ) );
	vec3 F = F_Schlick( f0, f90, dotVH );
	#ifdef USE_IRIDESCENCE
		F = mix( F, material.iridescenceFresnel, material.iridescence );
	#endif
	#ifdef USE_ANISOTROPY
		float dotTL = dot( material.anisotropyT, lightDir );
		float dotTV = dot( material.anisotropyT, viewDir );
		float dotTH = dot( material.anisotropyT, halfDir );
		float dotBL = dot( material.anisotropyB, lightDir );
		float dotBV = dot( material.anisotropyB, viewDir );
		float dotBH = dot( material.anisotropyB, halfDir );
		float V = V_GGX_SmithCorrelated_Anisotropic( material.alphaT, alpha, dotTV, dotBV, dotTL, dotBL, dotNV, dotNL );
		float D = D_GGX_Anisotropic( material.alphaT, alpha, dotNH, dotTH, dotBH );
	#else
		float V = V_GGX_SmithCorrelated( alpha, dotNL, dotNV );
		float D = D_GGX( alpha, dotNH );
	#endif
	return F * ( V * D );
}
vec2 LTC_Uv( const in vec3 N, const in vec3 V, const in float roughness ) {
	const float LUT_SIZE = 64.0;
	const float LUT_SCALE = ( LUT_SIZE - 1.0 ) / LUT_SIZE;
	const float LUT_BIAS = 0.5 / LUT_SIZE;
	float dotNV = saturate( dot( N, V ) );
	vec2 uv = vec2( roughness, sqrt( 1.0 - dotNV ) );
	uv = uv * LUT_SCALE + LUT_BIAS;
	return uv;
}
float LTC_ClippedSphereFormFactor( const in vec3 f ) {
	float l = length( f );
	return max( ( l * l + f.z ) / ( l + 1.0 ), 0.0 );
}
vec3 LTC_EdgeVectorFormFactor( const in vec3 v1, const in vec3 v2 ) {
	float x = dot( v1, v2 );
	float y = abs( x );
	float a = 0.8543985 + ( 0.4965155 + 0.0145206 * y ) * y;
	float b = 3.4175940 + ( 4.1616724 + y ) * y;
	float v = a / b;
	float theta_sintheta = ( x > 0.0 ) ? v : 0.5 * inversesqrt( max( 1.0 - x * x, 1e-7 ) ) - v;
	return cross( v1, v2 ) * theta_sintheta;
}
vec3 LTC_Evaluate( const in vec3 N, const in vec3 V, const in vec3 P, const in mat3 mInv, const in vec3 rectCoords[ 4 ] ) {
	vec3 v1 = rectCoords[ 1 ] - rectCoords[ 0 ];
	vec3 v2 = rectCoords[ 3 ] - rectCoords[ 0 ];
	vec3 lightNormal = cross( v1, v2 );
	if( dot( lightNormal, P - rectCoords[ 0 ] ) < 0.0 ) return vec3( 0.0 );
	vec3 T1, T2;
	T1 = normalize( V - N * dot( V, N ) );
	T2 = - cross( N, T1 );
	mat3 mat = mInv * transpose( mat3( T1, T2, N ) );
	vec3 coords[ 4 ];
	coords[ 0 ] = mat * ( rectCoords[ 0 ] - P );
	coords[ 1 ] = mat * ( rectCoords[ 1 ] - P );
	coords[ 2 ] = mat * ( rectCoords[ 2 ] - P );
	coords[ 3 ] = mat * ( rectCoords[ 3 ] - P );
	coords[ 0 ] = normalize( coords[ 0 ] );
	coords[ 1 ] = normalize( coords[ 1 ] );
	coords[ 2 ] = normalize( coords[ 2 ] );
	coords[ 3 ] = normalize( coords[ 3 ] );
	vec3 vectorFormFactor = vec3( 0.0 );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 0 ], coords[ 1 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 1 ], coords[ 2 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 2 ], coords[ 3 ] );
	vectorFormFactor += LTC_EdgeVectorFormFactor( coords[ 3 ], coords[ 0 ] );
	float result = LTC_ClippedSphereFormFactor( vectorFormFactor );
	return vec3( result );
}
#if defined( USE_SHEEN )
float D_Charlie( float roughness, float dotNH ) {
	float alpha = pow2( roughness );
	float invAlpha = 1.0 / alpha;
	float cos2h = dotNH * dotNH;
	float sin2h = max( 1.0 - cos2h, 0.0078125 );
	return ( 2.0 + invAlpha ) * pow( sin2h, invAlpha * 0.5 ) / ( 2.0 * PI );
}
float V_Neubelt( float dotNV, float dotNL ) {
	return saturate( 1.0 / ( 4.0 * ( dotNL + dotNV - dotNL * dotNV ) ) );
}
vec3 BRDF_Sheen( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, vec3 sheenColor, const in float sheenRoughness ) {
	vec3 halfDir = normalize( lightDir + viewDir );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	float dotNH = saturate( dot( normal, halfDir ) );
	float D = D_Charlie( sheenRoughness, dotNH );
	float V = V_Neubelt( dotNV, dotNL );
	return sheenColor * ( D * V );
}
#endif
float IBLSheenBRDF( const in vec3 normal, const in vec3 viewDir, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	float r2 = roughness * roughness;
	float rInv = 1.0 / ( roughness + 0.1 );
	float a = -1.9362 + 1.0678 * roughness + 0.4573 * r2 - 0.8469 * rInv;
	float b = -0.6014 + 0.5538 * roughness - 0.4670 * r2 - 0.1255 * rInv;
	float DG = exp( a * dotNV + b );
	return saturate( DG );
}
vec3 EnvironmentBRDF( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness ) {
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	return specularColor * fab.x + specularF90 * fab.y;
}
#ifdef USE_IRIDESCENCE
void computeMultiscatteringIridescence( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float iridescence, const in vec3 iridescenceF0, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#else
void computeMultiscattering( const in vec3 normal, const in vec3 viewDir, const in vec3 specularColor, const in float specularF90, const in float roughness, inout vec3 singleScatter, inout vec3 multiScatter ) {
#endif
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 fab = texture2D( dfgLUT, vec2( roughness, dotNV ) ).rg;
	#ifdef USE_IRIDESCENCE
		vec3 Fr = mix( specularColor, iridescenceF0, iridescence );
	#else
		vec3 Fr = specularColor;
	#endif
	vec3 FssEss = Fr * fab.x + specularF90 * fab.y;
	float Ess = fab.x + fab.y;
	float Ems = 1.0 - Ess;
	vec3 Favg = Fr + ( 1.0 - Fr ) * 0.047619;	vec3 Fms = FssEss * Favg / ( 1.0 - Ems * Favg );
	singleScatter += FssEss;
	multiScatter += Fms * Ems;
}
vec3 BRDF_GGX_Multiscatter( const in vec3 lightDir, const in vec3 viewDir, const in vec3 normal, const in PhysicalMaterial material ) {
	vec3 singleScatter = BRDF_GGX( lightDir, viewDir, normal, material );
	float dotNL = saturate( dot( normal, lightDir ) );
	float dotNV = saturate( dot( normal, viewDir ) );
	vec2 dfgV = texture2D( dfgLUT, vec2( material.roughness, dotNV ) ).rg;
	vec2 dfgL = texture2D( dfgLUT, vec2( material.roughness, dotNL ) ).rg;
	vec3 FssEss_V = material.specularColorBlended * dfgV.x + material.specularF90 * dfgV.y;
	vec3 FssEss_L = material.specularColorBlended * dfgL.x + material.specularF90 * dfgL.y;
	float Ess_V = dfgV.x + dfgV.y;
	float Ess_L = dfgL.x + dfgL.y;
	float Ems_V = 1.0 - Ess_V;
	float Ems_L = 1.0 - Ess_L;
	vec3 Favg = material.specularColorBlended + ( 1.0 - material.specularColorBlended ) * 0.047619;
	vec3 Fms = FssEss_V * FssEss_L * Favg / ( 1.0 - Ems_V * Ems_L * Favg + EPSILON );
	float compensationFactor = Ems_V * Ems_L;
	vec3 multiScatter = Fms * compensationFactor;
	return singleScatter + multiScatter;
}
#if NUM_RECT_AREA_LIGHTS > 0
	void RE_Direct_RectArea_Physical( const in RectAreaLight rectAreaLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
		vec3 normal = geometryNormal;
		vec3 viewDir = geometryViewDir;
		vec3 position = geometryPosition;
		vec3 lightPos = rectAreaLight.position;
		vec3 halfWidth = rectAreaLight.halfWidth;
		vec3 halfHeight = rectAreaLight.halfHeight;
		vec3 lightColor = rectAreaLight.color;
		float roughness = material.roughness;
		vec3 rectCoords[ 4 ];
		rectCoords[ 0 ] = lightPos + halfWidth - halfHeight;		rectCoords[ 1 ] = lightPos - halfWidth - halfHeight;
		rectCoords[ 2 ] = lightPos - halfWidth + halfHeight;
		rectCoords[ 3 ] = lightPos + halfWidth + halfHeight;
		vec2 uv = LTC_Uv( normal, viewDir, roughness );
		vec4 t1 = texture2D( ltc_1, uv );
		vec4 t2 = texture2D( ltc_2, uv );
		mat3 mInv = mat3(
			vec3( t1.x, 0, t1.y ),
			vec3(    0, 1,    0 ),
			vec3( t1.z, 0, t1.w )
		);
		vec3 fresnel = ( material.specularColorBlended * t2.x + ( material.specularF90 - material.specularColorBlended ) * t2.y );
		reflectedLight.directSpecular += lightColor * fresnel * LTC_Evaluate( normal, viewDir, position, mInv, rectCoords );
		reflectedLight.directDiffuse += lightColor * material.diffuseContribution * LTC_Evaluate( normal, viewDir, position, mat3( 1.0 ), rectCoords );
		#ifdef USE_CLEARCOAT
			vec3 Ncc = geometryClearcoatNormal;
			vec2 uvClearcoat = LTC_Uv( Ncc, viewDir, material.clearcoatRoughness );
			vec4 t1Clearcoat = texture2D( ltc_1, uvClearcoat );
			vec4 t2Clearcoat = texture2D( ltc_2, uvClearcoat );
			mat3 mInvClearcoat = mat3(
				vec3( t1Clearcoat.x, 0, t1Clearcoat.y ),
				vec3(             0, 1,             0 ),
				vec3( t1Clearcoat.z, 0, t1Clearcoat.w )
			);
			vec3 fresnelClearcoat = material.clearcoatF0 * t2Clearcoat.x + ( material.clearcoatF90 - material.clearcoatF0 ) * t2Clearcoat.y;
			clearcoatSpecularDirect += lightColor * fresnelClearcoat * LTC_Evaluate( Ncc, viewDir, position, mInvClearcoat, rectCoords );
		#endif
	}
#endif
void RE_Direct_Physical( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	float dotNL = saturate( dot( geometryNormal, directLight.direction ) );
	vec3 irradiance = dotNL * directLight.color;
	#ifdef USE_CLEARCOAT
		float dotNLcc = saturate( dot( geometryClearcoatNormal, directLight.direction ) );
		vec3 ccIrradiance = dotNLcc * directLight.color;
		clearcoatSpecularDirect += ccIrradiance * BRDF_GGX_Clearcoat( directLight.direction, geometryViewDir, geometryClearcoatNormal, material );
	#endif
	#ifdef USE_SHEEN
 
 		sheenSpecularDirect += irradiance * BRDF_Sheen( directLight.direction, geometryViewDir, geometryNormal, material.sheenColor, material.sheenRoughness );
 
 		float sheenAlbedoV = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
 		float sheenAlbedoL = IBLSheenBRDF( geometryNormal, directLight.direction, material.sheenRoughness );
 
 		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * max( sheenAlbedoV, sheenAlbedoL );
 
 		irradiance *= sheenEnergyComp;
 
 	#endif
	reflectedLight.directSpecular += irradiance * BRDF_GGX_Multiscatter( directLight.direction, geometryViewDir, geometryNormal, material );
	reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseContribution );
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
	vec3 diffuse = irradiance * BRDF_Lambert( material.diffuseContribution );
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		diffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectDiffuse += diffuse;
}
void RE_IndirectSpecular_Physical( const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
	#ifdef USE_CLEARCOAT
		clearcoatSpecularIndirect += clearcoatRadiance * EnvironmentBRDF( geometryClearcoatNormal, geometryViewDir, material.clearcoatF0, material.clearcoatF90, material.clearcoatRoughness );
	#endif
	#ifdef USE_SHEEN
		sheenSpecularIndirect += irradiance * material.sheenColor * IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness ) * RECIPROCAL_PI;
 	#endif
	vec3 singleScatteringDielectric = vec3( 0.0 );
	vec3 multiScatteringDielectric = vec3( 0.0 );
	vec3 singleScatteringMetallic = vec3( 0.0 );
	vec3 multiScatteringMetallic = vec3( 0.0 );
	#ifdef USE_IRIDESCENCE
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.iridescence, material.iridescenceFresnelDielectric, material.roughness, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscatteringIridescence( geometryNormal, geometryViewDir, material.diffuseColor, material.specularF90, material.iridescence, material.iridescenceFresnelMetallic, material.roughness, singleScatteringMetallic, multiScatteringMetallic );
	#else
		computeMultiscattering( geometryNormal, geometryViewDir, material.specularColor, material.specularF90, material.roughness, singleScatteringDielectric, multiScatteringDielectric );
		computeMultiscattering( geometryNormal, geometryViewDir, material.diffuseColor, material.specularF90, material.roughness, singleScatteringMetallic, multiScatteringMetallic );
	#endif
	vec3 singleScattering = mix( singleScatteringDielectric, singleScatteringMetallic, material.metalness );
	vec3 multiScattering = mix( multiScatteringDielectric, multiScatteringMetallic, material.metalness );
	vec3 totalScatteringDielectric = singleScatteringDielectric + multiScatteringDielectric;
	vec3 diffuse = material.diffuseContribution * ( 1.0 - totalScatteringDielectric );
	vec3 cosineWeightedIrradiance = irradiance * RECIPROCAL_PI;
	vec3 indirectSpecular = radiance * singleScattering;
	indirectSpecular += multiScattering * cosineWeightedIrradiance;
	vec3 indirectDiffuse = diffuse * cosineWeightedIrradiance;
	#ifdef USE_SHEEN
		float sheenAlbedo = IBLSheenBRDF( geometryNormal, geometryViewDir, material.sheenRoughness );
		float sheenEnergyComp = 1.0 - max3( material.sheenColor ) * sheenAlbedo;
		indirectSpecular *= sheenEnergyComp;
		indirectDiffuse *= sheenEnergyComp;
	#endif
	reflectedLight.indirectSpecular += indirectSpecular;
	reflectedLight.indirectDiffuse += indirectDiffuse;
}
#define RE_Direct				RE_Direct_Physical
#define RE_Direct_RectArea		RE_Direct_RectArea_Physical
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular		RE_IndirectSpecular_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) {
	return saturate( pow( dotNV + ambientOcclusion, exp2( - 16.0 * roughness - 1.0 ) ) - 1.0 + ambientOcclusion );
}`,Cm=`
vec3 geometryPosition = - vViewPosition;
vec3 geometryNormal = normal;
vec3 geometryViewDir = ( isOrthographic ) ? vec3( 0, 0, 1 ) : normalize( vViewPosition );
vec3 geometryClearcoatNormal = vec3( 0.0 );
#ifdef USE_CLEARCOAT
	geometryClearcoatNormal = clearcoatNormal;
#endif
#ifdef USE_IRIDESCENCE
	float dotNVi = saturate( dot( normal, geometryViewDir ) );
	if ( material.iridescenceThickness == 0.0 ) {
		material.iridescence = 0.0;
	} else {
		material.iridescence = saturate( material.iridescence );
	}
	if ( material.iridescence > 0.0 ) {
		material.iridescenceFresnelDielectric = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.specularColor );
		material.iridescenceFresnelMetallic = evalIridescence( 1.0, material.iridescenceIOR, dotNVi, material.iridescenceThickness, material.diffuseColor );
		material.iridescenceFresnel = mix( material.iridescenceFresnelDielectric, material.iridescenceFresnelMetallic, material.metalness );
		material.iridescenceF0 = Schlick_to_F0( material.iridescenceFresnel, 1.0, dotNVi );
	}
#endif
IncidentLight directLight;
#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )
	PointLight pointLight;
	#if defined( USE_SHADOWMAP ) && NUM_POINT_LIGHT_SHADOWS > 0
	PointLightShadow pointLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHTS; i ++ ) {
		pointLight = pointLights[ i ];
		getPointLightInfo( pointLight, geometryPosition, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_POINT_LIGHT_SHADOWS ) && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
		pointLightShadow = pointLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getPointShadow( pointShadowMap[ i ], pointLightShadow.shadowMapSize, pointLightShadow.shadowIntensity, pointLightShadow.shadowBias, pointLightShadow.shadowRadius, vPointShadowCoord[ i ], pointLightShadow.shadowCameraNear, pointLightShadow.shadowCameraFar ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )
	SpotLight spotLight;
	vec4 spotColor;
	vec3 spotLightCoord;
	bool inSpotLightMap;
	#if defined( USE_SHADOWMAP ) && NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHTS; i ++ ) {
		spotLight = spotLights[ i ];
		getSpotLightInfo( spotLight, geometryPosition, directLight );
		#if ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#define SPOT_LIGHT_MAP_INDEX UNROLLED_LOOP_INDEX
		#elif ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		#define SPOT_LIGHT_MAP_INDEX NUM_SPOT_LIGHT_MAPS
		#else
		#define SPOT_LIGHT_MAP_INDEX ( UNROLLED_LOOP_INDEX - NUM_SPOT_LIGHT_SHADOWS + NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS )
		#endif
		#if ( SPOT_LIGHT_MAP_INDEX < NUM_SPOT_LIGHT_MAPS )
			spotLightCoord = vSpotLightCoord[ i ].xyz / vSpotLightCoord[ i ].w;
			inSpotLightMap = all( lessThan( abs( spotLightCoord * 2. - 1. ), vec3( 1.0 ) ) );
			spotColor = texture2D( spotLightMap[ SPOT_LIGHT_MAP_INDEX ], spotLightCoord.xy );
			directLight.color = inSpotLightMap ? directLight.color * spotColor.rgb : directLight.color;
		#endif
		#undef SPOT_LIGHT_MAP_INDEX
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
		spotLightShadow = spotLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( spotShadowMap[ i ], spotLightShadow.shadowMapSize, spotLightShadow.shadowIntensity, spotLightShadow.shadowBias, spotLightShadow.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
	DirectionalLight directionalLight;
	#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLightShadow;
	#endif
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHTS; i ++ ) {
		directionalLight = directionalLights[ i ];
		getDirectionalLightInfo( directionalLight, directLight );
		#if defined( USE_SHADOWMAP ) && ( UNROLLED_LOOP_INDEX < NUM_DIR_LIGHT_SHADOWS )
		directionalLightShadow = directionalLightShadows[ i ];
		directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ], directionalLightShadow.shadowMapSize, directionalLightShadow.shadowIntensity, directionalLightShadow.shadowBias, directionalLightShadow.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
		#endif
		RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if ( NUM_RECT_AREA_LIGHTS > 0 ) && defined( RE_Direct_RectArea )
	RectAreaLight rectAreaLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_RECT_AREA_LIGHTS; i ++ ) {
		rectAreaLight = rectAreaLights[ i ];
		RE_Direct_RectArea( rectAreaLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
	}
	#pragma unroll_loop_end
#endif
#if defined( RE_IndirectDiffuse )
	vec3 iblIrradiance = vec3( 0.0 );
	vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );
	#if defined( USE_LIGHT_PROBES )
		irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );
	#endif
	#if ( NUM_HEMI_LIGHTS > 0 )
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_HEMI_LIGHTS; i ++ ) {
			irradiance += getHemisphereLightIrradiance( hemisphereLights[ i ], geometryNormal );
		}
		#pragma unroll_loop_end
	#endif
#endif
#if defined( RE_IndirectSpecular )
	vec3 radiance = vec3( 0.0 );
	vec3 clearcoatRadiance = vec3( 0.0 );
#endif`,Pm=`#if defined( RE_IndirectDiffuse )
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;
		irradiance += lightMapIrradiance;
	#endif
	#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_CUBE_UV )
		#if defined( STANDARD ) || defined( LAMBERT ) || defined( PHONG )
			iblIrradiance += getIBLIrradiance( geometryNormal );
		#endif
	#endif
#endif
#if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
	#ifdef USE_ANISOTROPY
		radiance += getIBLAnisotropyRadiance( geometryViewDir, geometryNormal, material.roughness, material.anisotropyB, material.anisotropy );
	#else
		radiance += getIBLRadiance( geometryViewDir, geometryNormal, material.roughness );
	#endif
	#ifdef USE_CLEARCOAT
		clearcoatRadiance += getIBLRadiance( geometryViewDir, geometryClearcoatNormal, material.clearcoatRoughness );
	#endif
#endif`,Im=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Lm=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Dm=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Nm=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Fm=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Um=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,Om=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Bm=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
	#if defined( USE_POINTS_UV )
		vec2 uv = vUv;
	#else
		vec2 uv = ( uvTransform * vec3( gl_PointCoord.x, 1.0 - gl_PointCoord.y, 1 ) ).xy;
	#endif
#endif
#ifdef USE_MAP
	diffuseColor *= texture2D( map, uv );
#endif
#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, uv ).g;
#endif`,km=`#if defined( USE_POINTS_UV )
	varying vec2 vUv;
#else
	#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
		uniform mat3 uvTransform;
	#endif
#endif
#ifdef USE_MAP
	uniform sampler2D map;
#endif
#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,zm=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Gm=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Vm=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,Hm=`#if defined( USE_MORPHCOLORS )
	vColor *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		#if defined( USE_COLOR_ALPHA )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ) * morphTargetInfluences[ i ];
		#elif defined( USE_COLOR )
			if ( morphTargetInfluences[ i ] != 0.0 ) vColor += getMorph( gl_VertexID, i, 2 ).rgb * morphTargetInfluences[ i ];
		#endif
	}
#endif`,Wm=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Xm=`#ifdef USE_MORPHTARGETS
	#ifndef USE_INSTANCING_MORPH
		uniform float morphTargetBaseInfluence;
		uniform float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	#endif
	uniform sampler2DArray morphTargetsTexture;
	uniform ivec2 morphTargetsTextureSize;
	vec4 getMorph( const in int vertexIndex, const in int morphTargetIndex, const in int offset ) {
		int texelIndex = vertexIndex * MORPHTARGETS_TEXTURE_STRIDE + offset;
		int y = texelIndex / morphTargetsTextureSize.x;
		int x = texelIndex - y * morphTargetsTextureSize.x;
		ivec3 morphUV = ivec3( x, y, morphTargetIndex );
		return texelFetch( morphTargetsTexture, morphUV, 0 );
	}
#endif`,qm=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Ym=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
#ifdef FLAT_SHADED
	vec3 fdx = dFdx( vViewPosition );
	vec3 fdy = dFdy( vViewPosition );
	vec3 normal = normalize( cross( fdx, fdy ) );
#else
	vec3 normal = normalize( vNormal );
	#ifdef DOUBLE_SIDED
		normal *= faceDirection;
	#endif
#endif
#if defined( USE_NORMALMAP_TANGENTSPACE ) || defined( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY )
	#ifdef USE_TANGENT
		mat3 tbn = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn = getTangentFrame( - vViewPosition, normal,
		#if defined( USE_NORMALMAP )
			vNormalMapUv
		#elif defined( USE_CLEARCOAT_NORMALMAP )
			vClearcoatNormalMapUv
		#else
			vUv
		#endif
		);
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn[0] *= faceDirection;
		tbn[1] *= faceDirection;
	#endif
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	#ifdef USE_TANGENT
		mat3 tbn2 = mat3( normalize( vTangent ), normalize( vBitangent ), normal );
	#else
		mat3 tbn2 = getTangentFrame( - vViewPosition, normal, vClearcoatNormalMapUv );
	#endif
	#if defined( DOUBLE_SIDED ) && ! defined( FLAT_SHADED )
		tbn2[0] *= faceDirection;
		tbn2[1] *= faceDirection;
	#endif
#endif
vec3 nonPerturbedNormal = normal;`,$m=`#ifdef USE_NORMALMAP_OBJECTSPACE
	normal = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	#ifdef FLIP_SIDED
		normal = - normal;
	#endif
	#ifdef DOUBLE_SIDED
		normal = normal * faceDirection;
	#endif
	normal = normalize( normalMatrix * normal );
#elif defined( USE_NORMALMAP_TANGENTSPACE )
	vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;
	mapN.xy *= normalScale;
	normal = normalize( tbn * mapN );
#elif defined( USE_BUMPMAP )
	normal = perturbNormalArb( - vViewPosition, normal, dHdxy_fwd(), faceDirection );
#endif`,Km=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,jm=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Zm=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
	#endif
#endif`,Qm=`#ifdef USE_NORMALMAP
	uniform sampler2D normalMap;
	uniform vec2 normalScale;
#endif
#ifdef USE_NORMALMAP_OBJECTSPACE
	uniform mat3 normalMatrix;
#endif
#if ! defined ( USE_TANGENT ) && ( defined ( USE_NORMALMAP_TANGENTSPACE ) || defined ( USE_CLEARCOAT_NORMALMAP ) || defined( USE_ANISOTROPY ) )
	mat3 getTangentFrame( vec3 eye_pos, vec3 surf_norm, vec2 uv ) {
		vec3 q0 = dFdx( eye_pos.xyz );
		vec3 q1 = dFdy( eye_pos.xyz );
		vec2 st0 = dFdx( uv.st );
		vec2 st1 = dFdy( uv.st );
		vec3 N = surf_norm;
		vec3 q1perp = cross( q1, N );
		vec3 q0perp = cross( N, q0 );
		vec3 T = q1perp * st0.x + q0perp * st1.x;
		vec3 B = q1perp * st0.y + q0perp * st1.y;
		float det = max( dot( T, T ), dot( B, B ) );
		float scale = ( det == 0.0 ) ? 0.0 : inversesqrt( det );
		return mat3( T * scale, B * scale, N );
	}
#endif`,Jm=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,eg=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,tg=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,ng=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,ig=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,sg=`vec3 packNormalToRGB( const in vec3 normal ) {
	return normalize( normal ) * 0.5 + 0.5;
}
vec3 unpackRGBToNormal( const in vec3 rgb ) {
	return 2.0 * rgb.xyz - 1.0;
}
const float PackUpscale = 256. / 255.;const float UnpackDownscale = 255. / 256.;const float ShiftRight8 = 1. / 256.;
const float Inv255 = 1. / 255.;
const vec4 PackFactors = vec4( 1.0, 256.0, 256.0 * 256.0, 256.0 * 256.0 * 256.0 );
const vec2 UnpackFactors2 = vec2( UnpackDownscale, 1.0 / PackFactors.g );
const vec3 UnpackFactors3 = vec3( UnpackDownscale / PackFactors.rg, 1.0 / PackFactors.b );
const vec4 UnpackFactors4 = vec4( UnpackDownscale / PackFactors.rgb, 1.0 / PackFactors.a );
vec4 packDepthToRGBA( const in float v ) {
	if( v <= 0.0 )
		return vec4( 0., 0., 0., 0. );
	if( v >= 1.0 )
		return vec4( 1., 1., 1., 1. );
	float vuf;
	float af = modf( v * PackFactors.a, vuf );
	float bf = modf( vuf * ShiftRight8, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec4( vuf * Inv255, gf * PackUpscale, bf * PackUpscale, af );
}
vec3 packDepthToRGB( const in float v ) {
	if( v <= 0.0 )
		return vec3( 0., 0., 0. );
	if( v >= 1.0 )
		return vec3( 1., 1., 1. );
	float vuf;
	float bf = modf( v * PackFactors.b, vuf );
	float gf = modf( vuf * ShiftRight8, vuf );
	return vec3( vuf * Inv255, gf * PackUpscale, bf );
}
vec2 packDepthToRG( const in float v ) {
	if( v <= 0.0 )
		return vec2( 0., 0. );
	if( v >= 1.0 )
		return vec2( 1., 1. );
	float vuf;
	float gf = modf( v * 256., vuf );
	return vec2( vuf * Inv255, gf );
}
float unpackRGBAToDepth( const in vec4 v ) {
	return dot( v, UnpackFactors4 );
}
float unpackRGBToDepth( const in vec3 v ) {
	return dot( v, UnpackFactors3 );
}
float unpackRGToDepth( const in vec2 v ) {
	return v.r * UnpackFactors2.r + v.g * UnpackFactors2.g;
}
vec4 pack2HalfToRGBA( const in vec2 v ) {
	vec4 r = vec4( v.x, fract( v.x * 255.0 ), v.y, fract( v.y * 255.0 ) );
	return vec4( r.x - r.y / 255.0, r.y, r.z - r.w / 255.0, r.w );
}
vec2 unpackRGBATo2Half( const in vec4 v ) {
	return vec2( v.x + ( v.y / 255.0 ), v.z + ( v.w / 255.0 ) );
}
float viewZToOrthographicDepth( const in float viewZ, const in float near, const in float far ) {
	return ( viewZ + near ) / ( near - far );
}
float orthographicDepthToViewZ( const in float depth, const in float near, const in float far ) {
	#ifdef USE_REVERSED_DEPTH_BUFFER
	
		return depth * ( far - near ) - far;
	#else
		return depth * ( near - far ) - near;
	#endif
}
float viewZToPerspectiveDepth( const in float viewZ, const in float near, const in float far ) {
	return ( ( near + viewZ ) * far ) / ( ( far - near ) * viewZ );
}
float perspectiveDepthToViewZ( const in float depth, const in float near, const in float far ) {
	
	#ifdef USE_REVERSED_DEPTH_BUFFER
		return ( near * far ) / ( ( near - far ) * depth - near );
	#else
		return ( near * far ) / ( ( far - near ) * depth - far );
	#endif
}`,rg=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,ag=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,og=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,lg=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,cg=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,hg=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,ug=`#if NUM_SPOT_LIGHT_COORDS > 0
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#if NUM_SPOT_LIGHT_MAPS > 0
	uniform sampler2D spotLightMap[ NUM_SPOT_LIGHT_MAPS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#else
			uniform sampler2D directionalShadowMap[ NUM_DIR_LIGHT_SHADOWS ];
		#endif
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform sampler2DShadow spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#else
			uniform sampler2D spotShadowMap[ NUM_SPOT_LIGHT_SHADOWS ];
		#endif
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#if defined( SHADOWMAP_TYPE_PCF )
			uniform samplerCubeShadow pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#elif defined( SHADOWMAP_TYPE_BASIC )
			uniform samplerCube pointShadowMap[ NUM_POINT_LIGHT_SHADOWS ];
		#endif
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float interleavedGradientNoise( vec2 position ) {
			return fract( 52.9829189 * fract( dot( position, vec2( 0.06711056, 0.00583715 ) ) ) );
		}
		vec2 vogelDiskSample( int sampleIndex, int samplesCount, float phi ) {
			const float goldenAngle = 2.399963229728653;
			float r = sqrt( ( float( sampleIndex ) + 0.5 ) / float( samplesCount ) );
			float theta = float( sampleIndex ) * goldenAngle + phi;
			return vec2( cos( theta ), sin( theta ) ) * r;
		}
	#endif
	#if defined( SHADOWMAP_TYPE_PCF )
		float getShadow( sampler2DShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			shadowCoord.z += shadowBias;
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
				float radius = shadowRadius * texelSize.x;
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
				shadow = (
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 0, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 1, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 2, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 3, 5, phi ) * radius, shadowCoord.z ) ) +
					texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( 4, 5, phi ) * radius, shadowCoord.z ) )
				) * 0.2;
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#elif defined( SHADOWMAP_TYPE_VSM )
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				vec2 distribution = texture2D( shadowMap, shadowCoord.xy ).rg;
				float mean = distribution.x;
				float variance = distribution.y * distribution.y;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					float hard_shadow = step( mean, shadowCoord.z );
				#else
					float hard_shadow = step( shadowCoord.z, mean );
				#endif
				
				if ( hard_shadow == 1.0 ) {
					shadow = 1.0;
				} else {
					variance = max( variance, 0.0000001 );
					float d = shadowCoord.z - mean;
					float p_max = variance / ( variance + d * d );
					p_max = clamp( ( p_max - 0.3 ) / 0.65, 0.0, 1.0 );
					shadow = max( hard_shadow, p_max );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#else
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				shadowCoord.z -= shadowBias;
			#else
				shadowCoord.z += shadowBias;
			#endif
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			bool frustumTest = inFrustum && shadowCoord.z <= 1.0;
			if ( frustumTest ) {
				float depth = texture2D( shadowMap, shadowCoord.xy ).r;
				#ifdef USE_REVERSED_DEPTH_BUFFER
					shadow = step( depth, shadowCoord.z );
				#else
					shadow = step( shadowCoord.z, depth );
				#endif
			}
			return mix( 1.0, shadow, shadowIntensity );
		}
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
	#if defined( SHADOWMAP_TYPE_PCF )
	float getPointShadow( samplerCubeShadow shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 bd3D = normalize( lightToPosition );
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			#ifdef USE_REVERSED_DEPTH_BUFFER
				float dp = ( shadowCameraNear * ( shadowCameraFar - viewSpaceZ ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
				dp -= shadowBias;
			#else
				float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
				dp += shadowBias;
			#endif
			float texelSize = shadowRadius / shadowMapSize.x;
			vec3 absDir = abs( bd3D );
			vec3 tangent = absDir.x > absDir.z ? vec3( 0.0, 1.0, 0.0 ) : vec3( 1.0, 0.0, 0.0 );
			tangent = normalize( cross( bd3D, tangent ) );
			vec3 bitangent = cross( bd3D, tangent );
			float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;
			vec2 sample0 = vogelDiskSample( 0, 5, phi );
			vec2 sample1 = vogelDiskSample( 1, 5, phi );
			vec2 sample2 = vogelDiskSample( 2, 5, phi );
			vec2 sample3 = vogelDiskSample( 3, 5, phi );
			vec2 sample4 = vogelDiskSample( 4, 5, phi );
			shadow = (
				texture( shadowMap, vec4( bd3D + ( tangent * sample0.x + bitangent * sample0.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample1.x + bitangent * sample1.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample2.x + bitangent * sample2.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample3.x + bitangent * sample3.y ) * texelSize, dp ) ) +
				texture( shadowMap, vec4( bd3D + ( tangent * sample4.x + bitangent * sample4.y ) * texelSize, dp ) )
			) * 0.2;
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#elif defined( SHADOWMAP_TYPE_BASIC )
	float getPointShadow( samplerCube shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord, float shadowCameraNear, float shadowCameraFar ) {
		float shadow = 1.0;
		vec3 lightToPosition = shadowCoord.xyz;
		vec3 absVec = abs( lightToPosition );
		float viewSpaceZ = max( max( absVec.x, absVec.y ), absVec.z );
		if ( viewSpaceZ - shadowCameraFar <= 0.0 && viewSpaceZ - shadowCameraNear >= 0.0 ) {
			float dp = ( shadowCameraFar * ( viewSpaceZ - shadowCameraNear ) ) / ( viewSpaceZ * ( shadowCameraFar - shadowCameraNear ) );
			dp += shadowBias;
			vec3 bd3D = normalize( lightToPosition );
			float depth = textureCube( shadowMap, bd3D ).r;
			#ifdef USE_REVERSED_DEPTH_BUFFER
				depth = 1.0 - depth;
			#endif
			shadow = step( dp, depth );
		}
		return mix( 1.0, shadow, shadowIntensity );
	}
	#endif
	#endif
#endif`,dg=`#if NUM_SPOT_LIGHT_COORDS > 0
	uniform mat4 spotLightMatrix[ NUM_SPOT_LIGHT_COORDS ];
	varying vec4 vSpotLightCoord[ NUM_SPOT_LIGHT_COORDS ];
#endif
#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
		uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ];
		varying vec4 vDirectionalShadowCoord[ NUM_DIR_LIGHT_SHADOWS ];
		struct DirectionalLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform DirectionalLightShadow directionalLightShadows[ NUM_DIR_LIGHT_SHADOWS ];
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
		struct SpotLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
		};
		uniform SpotLightShadow spotLightShadows[ NUM_SPOT_LIGHT_SHADOWS ];
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		uniform mat4 pointShadowMatrix[ NUM_POINT_LIGHT_SHADOWS ];
		varying vec4 vPointShadowCoord[ NUM_POINT_LIGHT_SHADOWS ];
		struct PointLightShadow {
			float shadowIntensity;
			float shadowBias;
			float shadowNormalBias;
			float shadowRadius;
			vec2 shadowMapSize;
			float shadowCameraNear;
			float shadowCameraFar;
		};
		uniform PointLightShadow pointLightShadows[ NUM_POINT_LIGHT_SHADOWS ];
	#endif
#endif`,fg=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
	vec3 shadowWorldNormal = inverseTransformDirection( transformedNormal, viewMatrix );
	vec4 shadowWorldPosition;
#endif
#if defined( USE_SHADOWMAP )
	#if NUM_DIR_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * directionalLightShadows[ i ].shadowNormalBias, 0 );
			vDirectionalShadowCoord[ i ] = directionalShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0
		#pragma unroll_loop_start
		for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
			shadowWorldPosition = worldPosition + vec4( shadowWorldNormal * pointLightShadows[ i ].shadowNormalBias, 0 );
			vPointShadowCoord[ i ] = pointShadowMatrix[ i ] * shadowWorldPosition;
		}
		#pragma unroll_loop_end
	#endif
#endif
#if NUM_SPOT_LIGHT_COORDS > 0
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_COORDS; i ++ ) {
		shadowWorldPosition = worldPosition;
		#if ( defined( USE_SHADOWMAP ) && UNROLLED_LOOP_INDEX < NUM_SPOT_LIGHT_SHADOWS )
			shadowWorldPosition.xyz += shadowWorldNormal * spotLightShadows[ i ].shadowNormalBias;
		#endif
		vSpotLightCoord[ i ] = spotLightMatrix[ i ] * shadowWorldPosition;
	}
	#pragma unroll_loop_end
#endif`,pg=`float getShadowMask() {
	float shadow = 1.0;
	#ifdef USE_SHADOWMAP
	#if NUM_DIR_LIGHT_SHADOWS > 0
	DirectionalLightShadow directionalLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_DIR_LIGHT_SHADOWS; i ++ ) {
		directionalLight = directionalLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( directionalShadowMap[ i ], directionalLight.shadowMapSize, directionalLight.shadowIntensity, directionalLight.shadowBias, directionalLight.shadowRadius, vDirectionalShadowCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_SPOT_LIGHT_SHADOWS > 0
	SpotLightShadow spotLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_SPOT_LIGHT_SHADOWS; i ++ ) {
		spotLight = spotLightShadows[ i ];
		shadow *= receiveShadow ? getShadow( spotShadowMap[ i ], spotLight.shadowMapSize, spotLight.shadowIntensity, spotLight.shadowBias, spotLight.shadowRadius, vSpotLightCoord[ i ] ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#if NUM_POINT_LIGHT_SHADOWS > 0 && ( defined( SHADOWMAP_TYPE_PCF ) || defined( SHADOWMAP_TYPE_BASIC ) )
	PointLightShadow pointLight;
	#pragma unroll_loop_start
	for ( int i = 0; i < NUM_POINT_LIGHT_SHADOWS; i ++ ) {
		pointLight = pointLightShadows[ i ];
		shadow *= receiveShadow ? getPointShadow( pointShadowMap[ i ], pointLight.shadowMapSize, pointLight.shadowIntensity, pointLight.shadowBias, pointLight.shadowRadius, vPointShadowCoord[ i ], pointLight.shadowCameraNear, pointLight.shadowCameraFar ) : 1.0;
	}
	#pragma unroll_loop_end
	#endif
	#endif
	return shadow;
}`,mg=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,gg=`#ifdef USE_SKINNING
	uniform mat4 bindMatrix;
	uniform mat4 bindMatrixInverse;
	uniform highp sampler2D boneTexture;
	mat4 getBoneMatrix( const in float i ) {
		int size = textureSize( boneTexture, 0 ).x;
		int j = int( i ) * 4;
		int x = j % size;
		int y = j / size;
		vec4 v1 = texelFetch( boneTexture, ivec2( x, y ), 0 );
		vec4 v2 = texelFetch( boneTexture, ivec2( x + 1, y ), 0 );
		vec4 v3 = texelFetch( boneTexture, ivec2( x + 2, y ), 0 );
		vec4 v4 = texelFetch( boneTexture, ivec2( x + 3, y ), 0 );
		return mat4( v1, v2, v3, v4 );
	}
#endif`,_g=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,xg=`#ifdef USE_SKINNING
	mat4 skinMatrix = mat4( 0.0 );
	skinMatrix += skinWeight.x * boneMatX;
	skinMatrix += skinWeight.y * boneMatY;
	skinMatrix += skinWeight.z * boneMatZ;
	skinMatrix += skinWeight.w * boneMatW;
	skinMatrix = bindMatrixInverse * skinMatrix * bindMatrix;
	objectNormal = vec4( skinMatrix * vec4( objectNormal, 0.0 ) ).xyz;
	#ifdef USE_TANGENT
		objectTangent = vec4( skinMatrix * vec4( objectTangent, 0.0 ) ).xyz;
	#endif
#endif`,vg=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,yg=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Mg=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Sg=`#ifndef saturate
#define saturate( a ) clamp( a, 0.0, 1.0 )
#endif
uniform float toneMappingExposure;
vec3 LinearToneMapping( vec3 color ) {
	return saturate( toneMappingExposure * color );
}
vec3 ReinhardToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	return saturate( color / ( vec3( 1.0 ) + color ) );
}
vec3 CineonToneMapping( vec3 color ) {
	color *= toneMappingExposure;
	color = max( vec3( 0.0 ), color - 0.004 );
	return pow( ( color * ( 6.2 * color + 0.5 ) ) / ( color * ( 6.2 * color + 1.7 ) + 0.06 ), vec3( 2.2 ) );
}
vec3 RRTAndODTFit( vec3 v ) {
	vec3 a = v * ( v + 0.0245786 ) - 0.000090537;
	vec3 b = v * ( 0.983729 * v + 0.4329510 ) + 0.238081;
	return a / b;
}
vec3 ACESFilmicToneMapping( vec3 color ) {
	const mat3 ACESInputMat = mat3(
		vec3( 0.59719, 0.07600, 0.02840 ),		vec3( 0.35458, 0.90834, 0.13383 ),
		vec3( 0.04823, 0.01566, 0.83777 )
	);
	const mat3 ACESOutputMat = mat3(
		vec3(  1.60475, -0.10208, -0.00327 ),		vec3( -0.53108,  1.10813, -0.07276 ),
		vec3( -0.07367, -0.00605,  1.07602 )
	);
	color *= toneMappingExposure / 0.6;
	color = ACESInputMat * color;
	color = RRTAndODTFit( color );
	color = ACESOutputMat * color;
	return saturate( color );
}
const mat3 LINEAR_REC2020_TO_LINEAR_SRGB = mat3(
	vec3( 1.6605, - 0.1246, - 0.0182 ),
	vec3( - 0.5876, 1.1329, - 0.1006 ),
	vec3( - 0.0728, - 0.0083, 1.1187 )
);
const mat3 LINEAR_SRGB_TO_LINEAR_REC2020 = mat3(
	vec3( 0.6274, 0.0691, 0.0164 ),
	vec3( 0.3293, 0.9195, 0.0880 ),
	vec3( 0.0433, 0.0113, 0.8956 )
);
vec3 agxDefaultContrastApprox( vec3 x ) {
	vec3 x2 = x * x;
	vec3 x4 = x2 * x2;
	return + 15.5 * x4 * x2
		- 40.14 * x4 * x
		+ 31.96 * x4
		- 6.868 * x2 * x
		+ 0.4298 * x2
		+ 0.1191 * x
		- 0.00232;
}
vec3 AgXToneMapping( vec3 color ) {
	const mat3 AgXInsetMatrix = mat3(
		vec3( 0.856627153315983, 0.137318972929847, 0.11189821299995 ),
		vec3( 0.0951212405381588, 0.761241990602591, 0.0767994186031903 ),
		vec3( 0.0482516061458583, 0.101439036467562, 0.811302368396859 )
	);
	const mat3 AgXOutsetMatrix = mat3(
		vec3( 1.1271005818144368, - 0.1413297634984383, - 0.14132976349843826 ),
		vec3( - 0.11060664309660323, 1.157823702216272, - 0.11060664309660294 ),
		vec3( - 0.016493938717834573, - 0.016493938717834257, 1.2519364065950405 )
	);
	const float AgxMinEv = - 12.47393;	const float AgxMaxEv = 4.026069;
	color *= toneMappingExposure;
	color = LINEAR_SRGB_TO_LINEAR_REC2020 * color;
	color = AgXInsetMatrix * color;
	color = max( color, 1e-10 );	color = log2( color );
	color = ( color - AgxMinEv ) / ( AgxMaxEv - AgxMinEv );
	color = clamp( color, 0.0, 1.0 );
	color = agxDefaultContrastApprox( color );
	color = AgXOutsetMatrix * color;
	color = pow( max( vec3( 0.0 ), color ), vec3( 2.2 ) );
	color = LINEAR_REC2020_TO_LINEAR_SRGB * color;
	color = clamp( color, 0.0, 1.0 );
	return color;
}
vec3 NeutralToneMapping( vec3 color ) {
	const float StartCompression = 0.8 - 0.04;
	const float Desaturation = 0.15;
	color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) );
	float offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
	color -= offset;
	float peak = max( color.r, max( color.g, color.b ) );
	if ( peak < StartCompression ) return color;
	float d = 1. - StartCompression;
	float newPeak = 1. - d * d / ( peak + d - StartCompression );
	color *= newPeak / peak;
	float g = 1. - 1. / ( Desaturation * ( peak - newPeak ) + 1. );
	return mix( color, vec3( newPeak ), g );
}
vec3 CustomToneMapping( vec3 color ) { return color; }`,bg=`#ifdef USE_TRANSMISSION
	material.transmission = transmission;
	material.transmissionAlpha = 1.0;
	material.thickness = thickness;
	material.attenuationDistance = attenuationDistance;
	material.attenuationColor = attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		material.transmission *= texture2D( transmissionMap, vTransmissionMapUv ).r;
	#endif
	#ifdef USE_THICKNESSMAP
		material.thickness *= texture2D( thicknessMap, vThicknessMapUv ).g;
	#endif
	vec3 pos = vWorldPosition;
	vec3 v = normalize( cameraPosition - pos );
	vec3 n = inverseTransformDirection( normal, viewMatrix );
	vec4 transmitted = getIBLVolumeRefraction(
		n, v, material.roughness, material.diffuseContribution, material.specularColorBlended, material.specularF90,
		pos, modelMatrix, viewMatrix, projectionMatrix, material.dispersion, material.ior, material.thickness,
		material.attenuationColor, material.attenuationDistance );
	material.transmissionAlpha = mix( material.transmissionAlpha, transmitted.a, material.transmission );
	totalDiffuse = mix( totalDiffuse, transmitted.rgb, material.transmission );
#endif`,wg=`#ifdef USE_TRANSMISSION
	uniform float transmission;
	uniform float thickness;
	uniform float attenuationDistance;
	uniform vec3 attenuationColor;
	#ifdef USE_TRANSMISSIONMAP
		uniform sampler2D transmissionMap;
	#endif
	#ifdef USE_THICKNESSMAP
		uniform sampler2D thicknessMap;
	#endif
	uniform vec2 transmissionSamplerSize;
	uniform sampler2D transmissionSamplerMap;
	uniform mat4 modelMatrix;
	uniform mat4 projectionMatrix;
	varying vec3 vWorldPosition;
	float w0( float a ) {
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - a + 3.0 ) - 3.0 ) + 1.0 );
	}
	float w1( float a ) {
		return ( 1.0 / 6.0 ) * ( a *  a * ( 3.0 * a - 6.0 ) + 4.0 );
	}
	float w2( float a ){
		return ( 1.0 / 6.0 ) * ( a * ( a * ( - 3.0 * a + 3.0 ) + 3.0 ) + 1.0 );
	}
	float w3( float a ) {
		return ( 1.0 / 6.0 ) * ( a * a * a );
	}
	float g0( float a ) {
		return w0( a ) + w1( a );
	}
	float g1( float a ) {
		return w2( a ) + w3( a );
	}
	float h0( float a ) {
		return - 1.0 + w1( a ) / ( w0( a ) + w1( a ) );
	}
	float h1( float a ) {
		return 1.0 + w3( a ) / ( w2( a ) + w3( a ) );
	}
	vec4 bicubic( sampler2D tex, vec2 uv, vec4 texelSize, float lod ) {
		uv = uv * texelSize.zw + 0.5;
		vec2 iuv = floor( uv );
		vec2 fuv = fract( uv );
		float g0x = g0( fuv.x );
		float g1x = g1( fuv.x );
		float h0x = h0( fuv.x );
		float h1x = h1( fuv.x );
		float h0y = h0( fuv.y );
		float h1y = h1( fuv.y );
		vec2 p0 = ( vec2( iuv.x + h0x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p1 = ( vec2( iuv.x + h1x, iuv.y + h0y ) - 0.5 ) * texelSize.xy;
		vec2 p2 = ( vec2( iuv.x + h0x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		vec2 p3 = ( vec2( iuv.x + h1x, iuv.y + h1y ) - 0.5 ) * texelSize.xy;
		return g0( fuv.y ) * ( g0x * textureLod( tex, p0, lod ) + g1x * textureLod( tex, p1, lod ) ) +
			g1( fuv.y ) * ( g0x * textureLod( tex, p2, lod ) + g1x * textureLod( tex, p3, lod ) );
	}
	vec4 textureBicubic( sampler2D sampler, vec2 uv, float lod ) {
		vec2 fLodSize = vec2( textureSize( sampler, int( lod ) ) );
		vec2 cLodSize = vec2( textureSize( sampler, int( lod + 1.0 ) ) );
		vec2 fLodSizeInv = 1.0 / fLodSize;
		vec2 cLodSizeInv = 1.0 / cLodSize;
		vec4 fSample = bicubic( sampler, uv, vec4( fLodSizeInv, fLodSize ), floor( lod ) );
		vec4 cSample = bicubic( sampler, uv, vec4( cLodSizeInv, cLodSize ), ceil( lod ) );
		return mix( fSample, cSample, fract( lod ) );
	}
	vec3 getVolumeTransmissionRay( const in vec3 n, const in vec3 v, const in float thickness, const in float ior, const in mat4 modelMatrix ) {
		vec3 refractionVector = refract( - v, normalize( n ), 1.0 / ior );
		vec3 modelScale;
		modelScale.x = length( vec3( modelMatrix[ 0 ].xyz ) );
		modelScale.y = length( vec3( modelMatrix[ 1 ].xyz ) );
		modelScale.z = length( vec3( modelMatrix[ 2 ].xyz ) );
		return normalize( refractionVector ) * thickness * modelScale;
	}
	float applyIorToRoughness( const in float roughness, const in float ior ) {
		return roughness * clamp( ior * 2.0 - 2.0, 0.0, 1.0 );
	}
	vec4 getTransmissionSample( const in vec2 fragCoord, const in float roughness, const in float ior ) {
		float lod = log2( transmissionSamplerSize.x ) * applyIorToRoughness( roughness, ior );
		return textureBicubic( transmissionSamplerMap, fragCoord.xy, lod );
	}
	vec3 volumeAttenuation( const in float transmissionDistance, const in vec3 attenuationColor, const in float attenuationDistance ) {
		if ( isinf( attenuationDistance ) ) {
			return vec3( 1.0 );
		} else {
			vec3 attenuationCoefficient = -log( attenuationColor ) / attenuationDistance;
			vec3 transmittance = exp( - attenuationCoefficient * transmissionDistance );			return transmittance;
		}
	}
	vec4 getIBLVolumeRefraction( const in vec3 n, const in vec3 v, const in float roughness, const in vec3 diffuseColor,
		const in vec3 specularColor, const in float specularF90, const in vec3 position, const in mat4 modelMatrix,
		const in mat4 viewMatrix, const in mat4 projMatrix, const in float dispersion, const in float ior, const in float thickness,
		const in vec3 attenuationColor, const in float attenuationDistance ) {
		vec4 transmittedLight;
		vec3 transmittance;
		#ifdef USE_DISPERSION
			float halfSpread = ( ior - 1.0 ) * 0.025 * dispersion;
			vec3 iors = vec3( ior - halfSpread, ior, ior + halfSpread );
			for ( int i = 0; i < 3; i ++ ) {
				vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, iors[ i ], modelMatrix );
				vec3 refractedRayExit = position + transmissionRay;
				vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
				vec2 refractionCoords = ndcPos.xy / ndcPos.w;
				refractionCoords += 1.0;
				refractionCoords /= 2.0;
				vec4 transmissionSample = getTransmissionSample( refractionCoords, roughness, iors[ i ] );
				transmittedLight[ i ] = transmissionSample[ i ];
				transmittedLight.a += transmissionSample.a;
				transmittance[ i ] = diffuseColor[ i ] * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance )[ i ];
			}
			transmittedLight.a /= 3.0;
		#else
			vec3 transmissionRay = getVolumeTransmissionRay( n, v, thickness, ior, modelMatrix );
			vec3 refractedRayExit = position + transmissionRay;
			vec4 ndcPos = projMatrix * viewMatrix * vec4( refractedRayExit, 1.0 );
			vec2 refractionCoords = ndcPos.xy / ndcPos.w;
			refractionCoords += 1.0;
			refractionCoords /= 2.0;
			transmittedLight = getTransmissionSample( refractionCoords, roughness, ior );
			transmittance = diffuseColor * volumeAttenuation( length( transmissionRay ), attenuationColor, attenuationDistance );
		#endif
		vec3 attenuatedColor = transmittance * transmittedLight.rgb;
		vec3 F = EnvironmentBRDF( n, v, specularColor, specularF90, roughness );
		float transmittanceFactor = ( transmittance.r + transmittance.g + transmittance.b ) / 3.0;
		return vec4( ( 1.0 - F ) * attenuatedColor, 1.0 - ( 1.0 - transmittedLight.a ) * transmittanceFactor );
	}
#endif`,Tg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_SPECULARMAP
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Eg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	varying vec2 vUv;
#endif
#ifdef USE_MAP
	uniform mat3 mapTransform;
	varying vec2 vMapUv;
#endif
#ifdef USE_ALPHAMAP
	uniform mat3 alphaMapTransform;
	varying vec2 vAlphaMapUv;
#endif
#ifdef USE_LIGHTMAP
	uniform mat3 lightMapTransform;
	varying vec2 vLightMapUv;
#endif
#ifdef USE_AOMAP
	uniform mat3 aoMapTransform;
	varying vec2 vAoMapUv;
#endif
#ifdef USE_BUMPMAP
	uniform mat3 bumpMapTransform;
	varying vec2 vBumpMapUv;
#endif
#ifdef USE_NORMALMAP
	uniform mat3 normalMapTransform;
	varying vec2 vNormalMapUv;
#endif
#ifdef USE_DISPLACEMENTMAP
	uniform mat3 displacementMapTransform;
	varying vec2 vDisplacementMapUv;
#endif
#ifdef USE_EMISSIVEMAP
	uniform mat3 emissiveMapTransform;
	varying vec2 vEmissiveMapUv;
#endif
#ifdef USE_METALNESSMAP
	uniform mat3 metalnessMapTransform;
	varying vec2 vMetalnessMapUv;
#endif
#ifdef USE_ROUGHNESSMAP
	uniform mat3 roughnessMapTransform;
	varying vec2 vRoughnessMapUv;
#endif
#ifdef USE_ANISOTROPYMAP
	uniform mat3 anisotropyMapTransform;
	varying vec2 vAnisotropyMapUv;
#endif
#ifdef USE_CLEARCOATMAP
	uniform mat3 clearcoatMapTransform;
	varying vec2 vClearcoatMapUv;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform mat3 clearcoatNormalMapTransform;
	varying vec2 vClearcoatNormalMapUv;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform mat3 clearcoatRoughnessMapTransform;
	varying vec2 vClearcoatRoughnessMapUv;
#endif
#ifdef USE_SHEEN_COLORMAP
	uniform mat3 sheenColorMapTransform;
	varying vec2 vSheenColorMapUv;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	uniform mat3 sheenRoughnessMapTransform;
	varying vec2 vSheenRoughnessMapUv;
#endif
#ifdef USE_IRIDESCENCEMAP
	uniform mat3 iridescenceMapTransform;
	varying vec2 vIridescenceMapUv;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform mat3 iridescenceThicknessMapTransform;
	varying vec2 vIridescenceThicknessMapUv;
#endif
#ifdef USE_SPECULARMAP
	uniform mat3 specularMapTransform;
	varying vec2 vSpecularMapUv;
#endif
#ifdef USE_SPECULAR_COLORMAP
	uniform mat3 specularColorMapTransform;
	varying vec2 vSpecularColorMapUv;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	uniform mat3 specularIntensityMapTransform;
	varying vec2 vSpecularIntensityMapUv;
#endif
#ifdef USE_TRANSMISSIONMAP
	uniform mat3 transmissionMapTransform;
	varying vec2 vTransmissionMapUv;
#endif
#ifdef USE_THICKNESSMAP
	uniform mat3 thicknessMapTransform;
	varying vec2 vThicknessMapUv;
#endif`,Ag=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
	vUv = vec3( uv, 1 ).xy;
#endif
#ifdef USE_MAP
	vMapUv = ( mapTransform * vec3( MAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ALPHAMAP
	vAlphaMapUv = ( alphaMapTransform * vec3( ALPHAMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_LIGHTMAP
	vLightMapUv = ( lightMapTransform * vec3( LIGHTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_AOMAP
	vAoMapUv = ( aoMapTransform * vec3( AOMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_BUMPMAP
	vBumpMapUv = ( bumpMapTransform * vec3( BUMPMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_NORMALMAP
	vNormalMapUv = ( normalMapTransform * vec3( NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_DISPLACEMENTMAP
	vDisplacementMapUv = ( displacementMapTransform * vec3( DISPLACEMENTMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_EMISSIVEMAP
	vEmissiveMapUv = ( emissiveMapTransform * vec3( EMISSIVEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_METALNESSMAP
	vMetalnessMapUv = ( metalnessMapTransform * vec3( METALNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ROUGHNESSMAP
	vRoughnessMapUv = ( roughnessMapTransform * vec3( ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_ANISOTROPYMAP
	vAnisotropyMapUv = ( anisotropyMapTransform * vec3( ANISOTROPYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOATMAP
	vClearcoatMapUv = ( clearcoatMapTransform * vec3( CLEARCOATMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	vClearcoatNormalMapUv = ( clearcoatNormalMapTransform * vec3( CLEARCOAT_NORMALMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	vClearcoatRoughnessMapUv = ( clearcoatRoughnessMapTransform * vec3( CLEARCOAT_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCEMAP
	vIridescenceMapUv = ( iridescenceMapTransform * vec3( IRIDESCENCEMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	vIridescenceThicknessMapUv = ( iridescenceThicknessMapTransform * vec3( IRIDESCENCE_THICKNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_COLORMAP
	vSheenColorMapUv = ( sheenColorMapTransform * vec3( SHEEN_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SHEEN_ROUGHNESSMAP
	vSheenRoughnessMapUv = ( sheenRoughnessMapTransform * vec3( SHEEN_ROUGHNESSMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULARMAP
	vSpecularMapUv = ( specularMapTransform * vec3( SPECULARMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_COLORMAP
	vSpecularColorMapUv = ( specularColorMapTransform * vec3( SPECULAR_COLORMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_SPECULAR_INTENSITYMAP
	vSpecularIntensityMapUv = ( specularIntensityMapTransform * vec3( SPECULAR_INTENSITYMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_TRANSMISSIONMAP
	vTransmissionMapUv = ( transmissionMapTransform * vec3( TRANSMISSIONMAP_UV, 1 ) ).xy;
#endif
#ifdef USE_THICKNESSMAP
	vThicknessMapUv = ( thicknessMapTransform * vec3( THICKNESSMAP_UV, 1 ) ).xy;
#endif`,Rg=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`;const Cg=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Pg=`uniform sampler2D t2D;
uniform float backgroundIntensity;
varying vec2 vUv;
void main() {
	vec4 texColor = texture2D( t2D, vUv );
	#ifdef DECODE_VIDEO_TEXTURE
		texColor = vec4( mix( pow( texColor.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), texColor.rgb * 0.0773993808, vec3( lessThanEqual( texColor.rgb, vec3( 0.04045 ) ) ) ), texColor.w );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Ig=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Lg=`#ifdef ENVMAP_TYPE_CUBE
	uniform samplerCube envMap;
#elif defined( ENVMAP_TYPE_CUBE_UV )
	uniform sampler2D envMap;
#endif
uniform float flipEnvMap;
uniform float backgroundBlurriness;
uniform float backgroundIntensity;
uniform mat3 backgroundRotation;
varying vec3 vWorldDirection;
#include <cube_uv_reflection_fragment>
void main() {
	#ifdef ENVMAP_TYPE_CUBE
		vec4 texColor = textureCube( envMap, backgroundRotation * vec3( flipEnvMap * vWorldDirection.x, vWorldDirection.yz ) );
	#elif defined( ENVMAP_TYPE_CUBE_UV )
		vec4 texColor = textureCubeUV( envMap, backgroundRotation * vWorldDirection, backgroundBlurriness );
	#else
		vec4 texColor = vec4( 0.0, 0.0, 0.0, 1.0 );
	#endif
	texColor.rgb *= backgroundIntensity;
	gl_FragColor = texColor;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Dg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Ng=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Fg=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
varying vec2 vHighPrecisionZW;
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vHighPrecisionZW = gl_Position.zw;
}`,Ug=`#if DEPTH_PACKING == 3200
	uniform float opacity;
#endif
#include <common>
#include <packing>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
varying vec2 vHighPrecisionZW;
void main() {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#if DEPTH_PACKING == 3200
		diffuseColor.a = opacity;
	#endif
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <logdepthbuf_fragment>
	#ifdef USE_REVERSED_DEPTH_BUFFER
		float fragCoordZ = vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ];
	#else
		float fragCoordZ = 0.5 * vHighPrecisionZW[ 0 ] / vHighPrecisionZW[ 1 ] + 0.5;
	#endif
	#if DEPTH_PACKING == 3200
		gl_FragColor = vec4( vec3( 1.0 - fragCoordZ ), opacity );
	#elif DEPTH_PACKING == 3201
		gl_FragColor = packDepthToRGBA( fragCoordZ );
	#elif DEPTH_PACKING == 3202
		gl_FragColor = vec4( packDepthToRGB( fragCoordZ ), 1.0 );
	#elif DEPTH_PACKING == 3203
		gl_FragColor = vec4( packDepthToRG( fragCoordZ ), 0.0, 1.0 );
	#endif
}`,Og=`#define DISTANCE
varying vec3 vWorldPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <skinbase_vertex>
	#include <morphinstance_vertex>
	#ifdef USE_DISPLACEMENTMAP
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <worldpos_vertex>
	#include <clipping_planes_vertex>
	vWorldPosition = worldPosition.xyz;
}`,Bg=`#define DISTANCE
uniform vec3 referencePosition;
uniform float nearDistance;
uniform float farDistance;
varying vec3 vWorldPosition;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <clipping_planes_pars_fragment>
void main () {
	vec4 diffuseColor = vec4( 1.0 );
	#include <clipping_planes_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	float dist = length( vWorldPosition - referencePosition );
	dist = ( dist - nearDistance ) / ( farDistance - nearDistance );
	dist = saturate( dist );
	gl_FragColor = vec4( dist, 0.0, 0.0, 1.0 );
}`,kg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,zg=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Gg=`uniform float scale;
attribute float lineDistance;
varying float vLineDistance;
#include <common>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	vLineDistance = scale * lineDistance;
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,Vg=`uniform vec3 diffuse;
uniform float opacity;
uniform float dashSize;
uniform float totalSize;
varying float vLineDistance;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	if ( mod( vLineDistance, totalSize ) > dashSize ) {
		discard;
	}
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,Hg=`#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#if defined ( USE_ENVMAP ) || defined ( USE_SKINNING )
		#include <beginnormal_vertex>
		#include <morphnormal_vertex>
		#include <skinbase_vertex>
		#include <skinnormal_vertex>
		#include <defaultnormal_vertex>
	#endif
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <fog_vertex>
}`,Wg=`uniform vec3 diffuse;
uniform float opacity;
#ifndef FLAT_SHADED
	varying vec3 vNormal;
#endif
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <fog_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	#ifdef USE_LIGHTMAP
		vec4 lightMapTexel = texture2D( lightMap, vLightMapUv );
		reflectedLight.indirectDiffuse += lightMapTexel.rgb * lightMapIntensity * RECIPROCAL_PI;
	#else
		reflectedLight.indirectDiffuse += vec3( 1.0 );
	#endif
	#include <aomap_fragment>
	reflectedLight.indirectDiffuse *= diffuseColor.rgb;
	vec3 outgoingLight = reflectedLight.indirectDiffuse;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Xg=`#define LAMBERT
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,qg=`#define LAMBERT
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_lambert_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_lambert_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Yg=`#define MATCAP
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <color_pars_vertex>
#include <displacementmap_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
	vViewPosition = - mvPosition.xyz;
}`,$g=`#define MATCAP
uniform vec3 diffuse;
uniform float opacity;
uniform sampler2D matcap;
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	vec3 viewDir = normalize( vViewPosition );
	vec3 x = normalize( vec3( viewDir.z, 0.0, - viewDir.x ) );
	vec3 y = cross( viewDir, x );
	vec2 uv = vec2( dot( x, normal ), dot( y, normal ) ) * 0.495 + 0.5;
	#ifdef USE_MATCAP
		vec4 matcapColor = texture2D( matcap, uv );
	#else
		vec4 matcapColor = vec4( vec3( mix( 0.2, 0.8, uv.y ) ), 1.0 );
	#endif
	vec3 outgoingLight = diffuseColor.rgb * matcapColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Kg=`#define NORMAL
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	vViewPosition = - mvPosition.xyz;
#endif
}`,jg=`#define NORMAL
uniform float opacity;
#if defined( FLAT_SHADED ) || defined( USE_BUMPMAP ) || defined( USE_NORMALMAP_TANGENTSPACE )
	varying vec3 vViewPosition;
#endif
#include <uv_pars_fragment>
#include <normal_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( 0.0, 0.0, 0.0, opacity );
	#include <clipping_planes_fragment>
	#include <logdepthbuf_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	gl_FragColor = vec4( normalize( normal ) * 0.5 + 0.5, diffuseColor.a );
	#ifdef OPAQUE
		gl_FragColor.a = 1.0;
	#endif
}`,Zg=`#define PHONG
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <envmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <envmap_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,Qg=`#define PHONG
uniform vec3 diffuse;
uniform vec3 emissive;
uniform vec3 specular;
uniform float shininess;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_phong_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <specularmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <specularmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_phong_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + reflectedLight.directSpecular + reflectedLight.indirectSpecular + totalEmissiveRadiance;
	#include <envmap_fragment>
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,Jg=`#define STANDARD
varying vec3 vViewPosition;
#ifdef USE_TRANSMISSION
	varying vec3 vWorldPosition;
#endif
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
#ifdef USE_TRANSMISSION
	vWorldPosition = worldPosition.xyz;
#endif
}`,e0=`#define STANDARD
#ifdef PHYSICAL
	#define IOR
	#define USE_SPECULAR
#endif
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float roughness;
uniform float metalness;
uniform float opacity;
#ifdef IOR
	uniform float ior;
#endif
#ifdef USE_SPECULAR
	uniform float specularIntensity;
	uniform vec3 specularColor;
	#ifdef USE_SPECULAR_COLORMAP
		uniform sampler2D specularColorMap;
	#endif
	#ifdef USE_SPECULAR_INTENSITYMAP
		uniform sampler2D specularIntensityMap;
	#endif
#endif
#ifdef USE_CLEARCOAT
	uniform float clearcoat;
	uniform float clearcoatRoughness;
#endif
#ifdef USE_DISPERSION
	uniform float dispersion;
#endif
#ifdef USE_IRIDESCENCE
	uniform float iridescence;
	uniform float iridescenceIOR;
	uniform float iridescenceThicknessMinimum;
	uniform float iridescenceThicknessMaximum;
#endif
#ifdef USE_SHEEN
	uniform vec3 sheenColor;
	uniform float sheenRoughness;
	#ifdef USE_SHEEN_COLORMAP
		uniform sampler2D sheenColorMap;
	#endif
	#ifdef USE_SHEEN_ROUGHNESSMAP
		uniform sampler2D sheenRoughnessMap;
	#endif
#endif
#ifdef USE_ANISOTROPY
	uniform vec2 anisotropyVector;
	#ifdef USE_ANISOTROPYMAP
		uniform sampler2D anisotropyMap;
	#endif
#endif
varying vec3 vViewPosition;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <iridescence_fragment>
#include <cube_uv_reflection_fragment>
#include <envmap_common_pars_fragment>
#include <envmap_physical_pars_fragment>
#include <fog_pars_fragment>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_physical_pars_fragment>
#include <transmission_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <clearcoat_pars_fragment>
#include <iridescence_pars_fragment>
#include <roughnessmap_pars_fragment>
#include <metalnessmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <roughnessmap_fragment>
	#include <metalnessmap_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <clearcoat_normal_fragment_begin>
	#include <clearcoat_normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_physical_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 totalDiffuse = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
	vec3 totalSpecular = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
	#include <transmission_fragment>
	vec3 outgoingLight = totalDiffuse + totalSpecular + totalEmissiveRadiance;
	#ifdef USE_SHEEN
 
		outgoingLight = outgoingLight + sheenSpecularDirect + sheenSpecularIndirect;
 
 	#endif
	#ifdef USE_CLEARCOAT
		float dotNVcc = saturate( dot( geometryClearcoatNormal, geometryViewDir ) );
		vec3 Fcc = F_Schlick( material.clearcoatF0, material.clearcoatF90, dotNVcc );
		outgoingLight = outgoingLight * ( 1.0 - material.clearcoat * Fcc ) + ( clearcoatSpecularDirect + clearcoatSpecularIndirect ) * material.clearcoat;
	#endif
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,t0=`#define TOON
varying vec3 vViewPosition;
#include <common>
#include <batching_pars_vertex>
#include <uv_pars_vertex>
#include <displacementmap_pars_vertex>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <normal_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <normal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <displacementmap_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	vViewPosition = - mvPosition.xyz;
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,n0=`#define TOON
uniform vec3 diffuse;
uniform vec3 emissive;
uniform float opacity;
#include <common>
#include <dithering_pars_fragment>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <aomap_pars_fragment>
#include <lightmap_pars_fragment>
#include <emissivemap_pars_fragment>
#include <gradientmap_pars_fragment>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <normal_pars_fragment>
#include <lights_toon_pars_fragment>
#include <shadowmap_pars_fragment>
#include <bumpmap_pars_fragment>
#include <normalmap_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	ReflectedLight reflectedLight = ReflectedLight( vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ), vec3( 0.0 ) );
	vec3 totalEmissiveRadiance = emissive;
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <color_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	#include <normal_fragment_begin>
	#include <normal_fragment_maps>
	#include <emissivemap_fragment>
	#include <lights_toon_fragment>
	#include <lights_fragment_begin>
	#include <lights_fragment_maps>
	#include <lights_fragment_end>
	#include <aomap_fragment>
	vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
	#include <dithering_fragment>
}`,i0=`uniform float size;
uniform float scale;
#include <common>
#include <color_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
#ifdef USE_POINTS_UV
	varying vec2 vUv;
	uniform mat3 uvTransform;
#endif
void main() {
	#ifdef USE_POINTS_UV
		vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	#endif
	#include <color_vertex>
	#include <morphinstance_vertex>
	#include <morphcolor_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <project_vertex>
	gl_PointSize = size;
	#ifdef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) gl_PointSize *= ( scale / - mvPosition.z );
	#endif
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <worldpos_vertex>
	#include <fog_vertex>
}`,s0=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <color_pars_fragment>
#include <map_particle_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_particle_fragment>
	#include <color_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,r0=`#include <common>
#include <batching_pars_vertex>
#include <fog_pars_vertex>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <shadowmap_pars_vertex>
void main() {
	#include <batching_vertex>
	#include <beginnormal_vertex>
	#include <morphinstance_vertex>
	#include <morphnormal_vertex>
	#include <skinbase_vertex>
	#include <skinnormal_vertex>
	#include <defaultnormal_vertex>
	#include <begin_vertex>
	#include <morphtarget_vertex>
	#include <skinning_vertex>
	#include <project_vertex>
	#include <logdepthbuf_vertex>
	#include <worldpos_vertex>
	#include <shadowmap_vertex>
	#include <fog_vertex>
}`,a0=`uniform vec3 color;
uniform float opacity;
#include <common>
#include <fog_pars_fragment>
#include <bsdfs>
#include <lights_pars_begin>
#include <logdepthbuf_pars_fragment>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
void main() {
	#include <logdepthbuf_fragment>
	gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
	#include <premultiplied_alpha_fragment>
}`,o0=`uniform float rotation;
uniform vec2 center;
#include <common>
#include <uv_pars_vertex>
#include <fog_pars_vertex>
#include <logdepthbuf_pars_vertex>
#include <clipping_planes_pars_vertex>
void main() {
	#include <uv_vertex>
	vec4 mvPosition = modelViewMatrix[ 3 ];
	vec2 scale = vec2( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ) );
	#ifndef USE_SIZEATTENUATION
		bool isPerspective = isPerspectiveMatrix( projectionMatrix );
		if ( isPerspective ) scale *= - mvPosition.z;
	#endif
	vec2 alignedPosition = ( position.xy - ( center - vec2( 0.5 ) ) ) * scale;
	vec2 rotatedPosition;
	rotatedPosition.x = cos( rotation ) * alignedPosition.x - sin( rotation ) * alignedPosition.y;
	rotatedPosition.y = sin( rotation ) * alignedPosition.x + cos( rotation ) * alignedPosition.y;
	mvPosition.xy += rotatedPosition;
	gl_Position = projectionMatrix * mvPosition;
	#include <logdepthbuf_vertex>
	#include <clipping_planes_vertex>
	#include <fog_vertex>
}`,l0=`uniform vec3 diffuse;
uniform float opacity;
#include <common>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphamap_pars_fragment>
#include <alphatest_pars_fragment>
#include <alphahash_pars_fragment>
#include <fog_pars_fragment>
#include <logdepthbuf_pars_fragment>
#include <clipping_planes_pars_fragment>
void main() {
	vec4 diffuseColor = vec4( diffuse, opacity );
	#include <clipping_planes_fragment>
	vec3 outgoingLight = vec3( 0.0 );
	#include <logdepthbuf_fragment>
	#include <map_fragment>
	#include <alphamap_fragment>
	#include <alphatest_fragment>
	#include <alphahash_fragment>
	outgoingLight = diffuseColor.rgb;
	#include <opaque_fragment>
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
	#include <fog_fragment>
}`,Be={alphahash_fragment:Pp,alphahash_pars_fragment:Ip,alphamap_fragment:Lp,alphamap_pars_fragment:Dp,alphatest_fragment:Np,alphatest_pars_fragment:Fp,aomap_fragment:Up,aomap_pars_fragment:Op,batching_pars_vertex:Bp,batching_vertex:kp,begin_vertex:zp,beginnormal_vertex:Gp,bsdfs:Vp,iridescence_fragment:Hp,bumpmap_pars_fragment:Wp,clipping_planes_fragment:Xp,clipping_planes_pars_fragment:qp,clipping_planes_pars_vertex:Yp,clipping_planes_vertex:$p,color_fragment:Kp,color_pars_fragment:jp,color_pars_vertex:Zp,color_vertex:Qp,common:Jp,cube_uv_reflection_fragment:em,defaultnormal_vertex:tm,displacementmap_pars_vertex:nm,displacementmap_vertex:im,emissivemap_fragment:sm,emissivemap_pars_fragment:rm,colorspace_fragment:am,colorspace_pars_fragment:om,envmap_fragment:lm,envmap_common_pars_fragment:cm,envmap_pars_fragment:hm,envmap_pars_vertex:um,envmap_physical_pars_fragment:Sm,envmap_vertex:dm,fog_vertex:fm,fog_pars_vertex:pm,fog_fragment:mm,fog_pars_fragment:gm,gradientmap_pars_fragment:_m,lightmap_pars_fragment:xm,lights_lambert_fragment:vm,lights_lambert_pars_fragment:ym,lights_pars_begin:Mm,lights_toon_fragment:bm,lights_toon_pars_fragment:wm,lights_phong_fragment:Tm,lights_phong_pars_fragment:Em,lights_physical_fragment:Am,lights_physical_pars_fragment:Rm,lights_fragment_begin:Cm,lights_fragment_maps:Pm,lights_fragment_end:Im,logdepthbuf_fragment:Lm,logdepthbuf_pars_fragment:Dm,logdepthbuf_pars_vertex:Nm,logdepthbuf_vertex:Fm,map_fragment:Um,map_pars_fragment:Om,map_particle_fragment:Bm,map_particle_pars_fragment:km,metalnessmap_fragment:zm,metalnessmap_pars_fragment:Gm,morphinstance_vertex:Vm,morphcolor_vertex:Hm,morphnormal_vertex:Wm,morphtarget_pars_vertex:Xm,morphtarget_vertex:qm,normal_fragment_begin:Ym,normal_fragment_maps:$m,normal_pars_fragment:Km,normal_pars_vertex:jm,normal_vertex:Zm,normalmap_pars_fragment:Qm,clearcoat_normal_fragment_begin:Jm,clearcoat_normal_fragment_maps:eg,clearcoat_pars_fragment:tg,iridescence_pars_fragment:ng,opaque_fragment:ig,packing:sg,premultiplied_alpha_fragment:rg,project_vertex:ag,dithering_fragment:og,dithering_pars_fragment:lg,roughnessmap_fragment:cg,roughnessmap_pars_fragment:hg,shadowmap_pars_fragment:ug,shadowmap_pars_vertex:dg,shadowmap_vertex:fg,shadowmask_pars_fragment:pg,skinbase_vertex:mg,skinning_pars_vertex:gg,skinning_vertex:_g,skinnormal_vertex:xg,specularmap_fragment:vg,specularmap_pars_fragment:yg,tonemapping_fragment:Mg,tonemapping_pars_fragment:Sg,transmission_fragment:bg,transmission_pars_fragment:wg,uv_pars_fragment:Tg,uv_pars_vertex:Eg,uv_vertex:Ag,worldpos_vertex:Rg,background_vert:Cg,background_frag:Pg,backgroundCube_vert:Ig,backgroundCube_frag:Lg,cube_vert:Dg,cube_frag:Ng,depth_vert:Fg,depth_frag:Ug,distance_vert:Og,distance_frag:Bg,equirect_vert:kg,equirect_frag:zg,linedashed_vert:Gg,linedashed_frag:Vg,meshbasic_vert:Hg,meshbasic_frag:Wg,meshlambert_vert:Xg,meshlambert_frag:qg,meshmatcap_vert:Yg,meshmatcap_frag:$g,meshnormal_vert:Kg,meshnormal_frag:jg,meshphong_vert:Zg,meshphong_frag:Qg,meshphysical_vert:Jg,meshphysical_frag:e0,meshtoon_vert:t0,meshtoon_frag:n0,points_vert:i0,points_frag:s0,shadow_vert:r0,shadow_frag:a0,sprite_vert:o0,sprite_frag:l0},oe={common:{diffuse:{value:new le(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Oe},alphaMap:{value:null},alphaMapTransform:{value:new Oe},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Oe}},envmap:{envMap:{value:null},envMapRotation:{value:new Oe},flipEnvMap:{value:-1},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Oe}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Oe}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Oe},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Oe},normalScale:{value:new Ee(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Oe},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Oe}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Oe}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Oe}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new le(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null}},points:{diffuse:{value:new le(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Oe},alphaTest:{value:0},uvTransform:{value:new Oe}},sprite:{diffuse:{value:new le(16777215)},opacity:{value:1},center:{value:new Ee(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Oe},alphaMap:{value:null},alphaMapTransform:{value:new Oe},alphaTest:{value:0}}},bn={basic:{uniforms:Vt([oe.common,oe.specularmap,oe.envmap,oe.aomap,oe.lightmap,oe.fog]),vertexShader:Be.meshbasic_vert,fragmentShader:Be.meshbasic_frag},lambert:{uniforms:Vt([oe.common,oe.specularmap,oe.envmap,oe.aomap,oe.lightmap,oe.emissivemap,oe.bumpmap,oe.normalmap,oe.displacementmap,oe.fog,oe.lights,{emissive:{value:new le(0)},envMapIntensity:{value:1}}]),vertexShader:Be.meshlambert_vert,fragmentShader:Be.meshlambert_frag},phong:{uniforms:Vt([oe.common,oe.specularmap,oe.envmap,oe.aomap,oe.lightmap,oe.emissivemap,oe.bumpmap,oe.normalmap,oe.displacementmap,oe.fog,oe.lights,{emissive:{value:new le(0)},specular:{value:new le(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:Be.meshphong_vert,fragmentShader:Be.meshphong_frag},standard:{uniforms:Vt([oe.common,oe.envmap,oe.aomap,oe.lightmap,oe.emissivemap,oe.bumpmap,oe.normalmap,oe.displacementmap,oe.roughnessmap,oe.metalnessmap,oe.fog,oe.lights,{emissive:{value:new le(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Be.meshphysical_vert,fragmentShader:Be.meshphysical_frag},toon:{uniforms:Vt([oe.common,oe.aomap,oe.lightmap,oe.emissivemap,oe.bumpmap,oe.normalmap,oe.displacementmap,oe.gradientmap,oe.fog,oe.lights,{emissive:{value:new le(0)}}]),vertexShader:Be.meshtoon_vert,fragmentShader:Be.meshtoon_frag},matcap:{uniforms:Vt([oe.common,oe.bumpmap,oe.normalmap,oe.displacementmap,oe.fog,{matcap:{value:null}}]),vertexShader:Be.meshmatcap_vert,fragmentShader:Be.meshmatcap_frag},points:{uniforms:Vt([oe.points,oe.fog]),vertexShader:Be.points_vert,fragmentShader:Be.points_frag},dashed:{uniforms:Vt([oe.common,oe.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Be.linedashed_vert,fragmentShader:Be.linedashed_frag},depth:{uniforms:Vt([oe.common,oe.displacementmap]),vertexShader:Be.depth_vert,fragmentShader:Be.depth_frag},normal:{uniforms:Vt([oe.common,oe.bumpmap,oe.normalmap,oe.displacementmap,{opacity:{value:1}}]),vertexShader:Be.meshnormal_vert,fragmentShader:Be.meshnormal_frag},sprite:{uniforms:Vt([oe.sprite,oe.fog]),vertexShader:Be.sprite_vert,fragmentShader:Be.sprite_frag},background:{uniforms:{uvTransform:{value:new Oe},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Be.background_vert,fragmentShader:Be.background_frag},backgroundCube:{uniforms:{envMap:{value:null},flipEnvMap:{value:-1},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Oe}},vertexShader:Be.backgroundCube_vert,fragmentShader:Be.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Be.cube_vert,fragmentShader:Be.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Be.equirect_vert,fragmentShader:Be.equirect_frag},distance:{uniforms:Vt([oe.common,oe.displacementmap,{referencePosition:{value:new R},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Be.distance_vert,fragmentShader:Be.distance_frag},shadow:{uniforms:Vt([oe.lights,oe.fog,{color:{value:new le(0)},opacity:{value:1}}]),vertexShader:Be.shadow_vert,fragmentShader:Be.shadow_frag}};bn.physical={uniforms:Vt([bn.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Oe},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Oe},clearcoatNormalScale:{value:new Ee(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Oe},dispersion:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Oe},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Oe},sheen:{value:0},sheenColor:{value:new le(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Oe},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Oe},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Oe},transmissionSamplerSize:{value:new Ee},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Oe},attenuationDistance:{value:0},attenuationColor:{value:new le(0)},specularColor:{value:new le(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Oe},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Oe},anisotropyVector:{value:new Ee},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Oe}}]),vertexShader:Be.meshphysical_vert,fragmentShader:Be.meshphysical_frag};const Ar={r:0,b:0,g:0},mi=new qt,c0=new De;function h0(r,e,t,n,i,s){const a=new le(0);let l=i===!0?0:1,c,u,f=null,o=0,h=null;function d(x){let M=x.isScene===!0?x.background:null;if(M&&M.isTexture){const S=x.backgroundBlurriness>0;M=e.get(M,S)}return M}function p(x){let M=!1;const S=d(x);S===null?g(a,l):S&&S.isColor&&(g(S,1),M=!0);const E=r.xr.getEnvironmentBlendMode();E==="additive"?t.buffers.color.setClear(0,0,0,1,s):E==="alpha-blend"&&t.buffers.color.setClear(0,0,0,0,s),(r.autoClear||M)&&(t.buffers.depth.setTest(!0),t.buffers.depth.setMask(!0),t.buffers.color.setMask(!0),r.clear(r.autoClearColor,r.autoClearDepth,r.autoClearStencil))}function _(x,M){const S=d(M);S&&(S.isCubeTexture||S.mapping===Jr)?(u===void 0&&(u=new lt(new Cn(1,1,1),new Rt({name:"BackgroundCubeMaterial",uniforms:as(bn.backgroundCube.uniforms),vertexShader:bn.backgroundCube.vertexShader,fragmentShader:bn.backgroundCube.fragmentShader,side:Wt,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),u.geometry.deleteAttribute("normal"),u.geometry.deleteAttribute("uv"),u.onBeforeRender=function(E,T,P){this.matrixWorld.copyPosition(P.matrixWorld)},Object.defineProperty(u.material,"envMap",{get:function(){return this.uniforms.envMap.value}}),n.update(u)),mi.copy(M.backgroundRotation),mi.x*=-1,mi.y*=-1,mi.z*=-1,S.isCubeTexture&&S.isRenderTargetTexture===!1&&(mi.y*=-1,mi.z*=-1),u.material.uniforms.envMap.value=S,u.material.uniforms.flipEnvMap.value=S.isCubeTexture&&S.isRenderTargetTexture===!1?-1:1,u.material.uniforms.backgroundBlurriness.value=M.backgroundBlurriness,u.material.uniforms.backgroundIntensity.value=M.backgroundIntensity,u.material.uniforms.backgroundRotation.value.setFromMatrix4(c0.makeRotationFromEuler(mi)),u.material.toneMapped=We.getTransfer(S.colorSpace)!==Je,(f!==S||o!==S.version||h!==r.toneMapping)&&(u.material.needsUpdate=!0,f=S,o=S.version,h=r.toneMapping),u.layers.enableAll(),x.unshift(u,u.geometry,u.material,0,0,null)):S&&S.isTexture&&(c===void 0&&(c=new lt(new Yn(2,2),new Rt({name:"BackgroundMaterial",uniforms:as(bn.background.uniforms),vertexShader:bn.background.vertexShader,fragmentShader:bn.background.fragmentShader,side:on,depthTest:!1,depthWrite:!1,fog:!1,allowOverride:!1})),c.geometry.deleteAttribute("normal"),Object.defineProperty(c.material,"map",{get:function(){return this.uniforms.t2D.value}}),n.update(c)),c.material.uniforms.t2D.value=S,c.material.uniforms.backgroundIntensity.value=M.backgroundIntensity,c.material.toneMapped=We.getTransfer(S.colorSpace)!==Je,S.matrixAutoUpdate===!0&&S.updateMatrix(),c.material.uniforms.uvTransform.value.copy(S.matrix),(f!==S||o!==S.version||h!==r.toneMapping)&&(c.material.needsUpdate=!0,f=S,o=S.version,h=r.toneMapping),c.layers.enableAll(),x.unshift(c,c.geometry,c.material,0,0,null))}function g(x,M){x.getRGB(Ar,Cu(r)),t.buffers.color.setClear(Ar.r,Ar.g,Ar.b,M,s)}function m(){u!==void 0&&(u.geometry.dispose(),u.material.dispose(),u=void 0),c!==void 0&&(c.geometry.dispose(),c.material.dispose(),c=void 0)}return{getClearColor:function(){return a},setClearColor:function(x,M=1){a.set(x),l=M,g(a,l)},getClearAlpha:function(){return l},setClearAlpha:function(x){l=x,g(a,l)},render:p,addToRenderList:_,dispose:m}}function u0(r,e){const t=r.getParameter(r.MAX_VERTEX_ATTRIBS),n={},i=h(null);let s=i,a=!1;function l(C,D,O,B,G){let k=!1;const V=o(C,B,O,D);s!==V&&(s=V,u(s.object)),k=d(C,B,O,G),k&&p(C,B,O,G),G!==null&&e.update(G,r.ELEMENT_ARRAY_BUFFER),(k||a)&&(a=!1,S(C,D,O,B),G!==null&&r.bindBuffer(r.ELEMENT_ARRAY_BUFFER,e.get(G).buffer))}function c(){return r.createVertexArray()}function u(C){return r.bindVertexArray(C)}function f(C){return r.deleteVertexArray(C)}function o(C,D,O,B){const G=B.wireframe===!0;let k=n[D.id];k===void 0&&(k={},n[D.id]=k);const V=C.isInstancedMesh===!0?C.id:0;let Z=k[V];Z===void 0&&(Z={},k[V]=Z);let j=Z[O.id];j===void 0&&(j={},Z[O.id]=j);let ae=j[G];return ae===void 0&&(ae=h(c()),j[G]=ae),ae}function h(C){const D=[],O=[],B=[];for(let G=0;G<t;G++)D[G]=0,O[G]=0,B[G]=0;return{geometry:null,program:null,wireframe:!1,newAttributes:D,enabledAttributes:O,attributeDivisors:B,object:C,attributes:{},index:null}}function d(C,D,O,B){const G=s.attributes,k=D.attributes;let V=0;const Z=O.getAttributes();for(const j in Z)if(Z[j].location>=0){const ce=G[j];let de=k[j];if(de===void 0&&(j==="instanceMatrix"&&C.instanceMatrix&&(de=C.instanceMatrix),j==="instanceColor"&&C.instanceColor&&(de=C.instanceColor)),ce===void 0||ce.attribute!==de||de&&ce.data!==de.data)return!0;V++}return s.attributesNum!==V||s.index!==B}function p(C,D,O,B){const G={},k=D.attributes;let V=0;const Z=O.getAttributes();for(const j in Z)if(Z[j].location>=0){let ce=k[j];ce===void 0&&(j==="instanceMatrix"&&C.instanceMatrix&&(ce=C.instanceMatrix),j==="instanceColor"&&C.instanceColor&&(ce=C.instanceColor));const de={};de.attribute=ce,ce&&ce.data&&(de.data=ce.data),G[j]=de,V++}s.attributes=G,s.attributesNum=V,s.index=B}function _(){const C=s.newAttributes;for(let D=0,O=C.length;D<O;D++)C[D]=0}function g(C){m(C,0)}function m(C,D){const O=s.newAttributes,B=s.enabledAttributes,G=s.attributeDivisors;O[C]=1,B[C]===0&&(r.enableVertexAttribArray(C),B[C]=1),G[C]!==D&&(r.vertexAttribDivisor(C,D),G[C]=D)}function x(){const C=s.newAttributes,D=s.enabledAttributes;for(let O=0,B=D.length;O<B;O++)D[O]!==C[O]&&(r.disableVertexAttribArray(O),D[O]=0)}function M(C,D,O,B,G,k,V){V===!0?r.vertexAttribIPointer(C,D,O,G,k):r.vertexAttribPointer(C,D,O,B,G,k)}function S(C,D,O,B){_();const G=B.attributes,k=O.getAttributes(),V=D.defaultAttributeValues;for(const Z in k){const j=k[Z];if(j.location>=0){let ae=G[Z];if(ae===void 0&&(Z==="instanceMatrix"&&C.instanceMatrix&&(ae=C.instanceMatrix),Z==="instanceColor"&&C.instanceColor&&(ae=C.instanceColor)),ae!==void 0){const ce=ae.normalized,de=ae.itemSize,Ne=e.get(ae);if(Ne===void 0)continue;const qe=Ne.buffer,Ze=Ne.type,$=Ne.bytesPerElement,ne=Ze===r.INT||Ze===r.UNSIGNED_INT||ae.gpuType===vl;if(ae.isInterleavedBufferAttribute){const re=ae.data,Ue=re.stride,Re=ae.offset;if(re.isInstancedInterleavedBuffer){for(let Ie=0;Ie<j.locationSize;Ie++)m(j.location+Ie,re.meshPerAttribute);C.isInstancedMesh!==!0&&B._maxInstanceCount===void 0&&(B._maxInstanceCount=re.meshPerAttribute*re.count)}else for(let Ie=0;Ie<j.locationSize;Ie++)g(j.location+Ie);r.bindBuffer(r.ARRAY_BUFFER,qe);for(let Ie=0;Ie<j.locationSize;Ie++)M(j.location+Ie,de/j.locationSize,Ze,ce,Ue*$,(Re+de/j.locationSize*Ie)*$,ne)}else{if(ae.isInstancedBufferAttribute){for(let re=0;re<j.locationSize;re++)m(j.location+re,ae.meshPerAttribute);C.isInstancedMesh!==!0&&B._maxInstanceCount===void 0&&(B._maxInstanceCount=ae.meshPerAttribute*ae.count)}else for(let re=0;re<j.locationSize;re++)g(j.location+re);r.bindBuffer(r.ARRAY_BUFFER,qe);for(let re=0;re<j.locationSize;re++)M(j.location+re,de/j.locationSize,Ze,ce,de*$,de/j.locationSize*re*$,ne)}}else if(V!==void 0){const ce=V[Z];if(ce!==void 0)switch(ce.length){case 2:r.vertexAttrib2fv(j.location,ce);break;case 3:r.vertexAttrib3fv(j.location,ce);break;case 4:r.vertexAttrib4fv(j.location,ce);break;default:r.vertexAttrib1fv(j.location,ce)}}}}x()}function E(){b();for(const C in n){const D=n[C];for(const O in D){const B=D[O];for(const G in B){const k=B[G];for(const V in k)f(k[V].object),delete k[V];delete B[G]}}delete n[C]}}function T(C){if(n[C.id]===void 0)return;const D=n[C.id];for(const O in D){const B=D[O];for(const G in B){const k=B[G];for(const V in k)f(k[V].object),delete k[V];delete B[G]}}delete n[C.id]}function P(C){for(const D in n){const O=n[D];for(const B in O){const G=O[B];if(G[C.id]===void 0)continue;const k=G[C.id];for(const V in k)f(k[V].object),delete k[V];delete G[C.id]}}}function v(C){for(const D in n){const O=n[D],B=C.isInstancedMesh===!0?C.id:0,G=O[B];if(G!==void 0){for(const k in G){const V=G[k];for(const Z in V)f(V[Z].object),delete V[Z];delete G[k]}delete O[B],Object.keys(O).length===0&&delete n[D]}}}function b(){U(),a=!0,s!==i&&(s=i,u(s.object))}function U(){i.geometry=null,i.program=null,i.wireframe=!1}return{setup:l,reset:b,resetDefaultState:U,dispose:E,releaseStatesOfGeometry:T,releaseStatesOfObject:v,releaseStatesOfProgram:P,initAttributes:_,enableAttribute:g,disableUnusedAttributes:x}}function d0(r,e,t){let n;function i(u){n=u}function s(u,f){r.drawArrays(n,u,f),t.update(f,n,1)}function a(u,f,o){o!==0&&(r.drawArraysInstanced(n,u,f,o),t.update(f,n,o))}function l(u,f,o){if(o===0)return;e.get("WEBGL_multi_draw").multiDrawArraysWEBGL(n,u,0,f,0,o);let d=0;for(let p=0;p<o;p++)d+=f[p];t.update(d,n,1)}function c(u,f,o,h){if(o===0)return;const d=e.get("WEBGL_multi_draw");if(d===null)for(let p=0;p<u.length;p++)a(u[p],f[p],h[p]);else{d.multiDrawArraysInstancedWEBGL(n,u,0,f,0,h,0,o);let p=0;for(let _=0;_<o;_++)p+=f[_]*h[_];t.update(p,n,1)}}this.setMode=i,this.render=s,this.renderInstances=a,this.renderMultiDraw=l,this.renderMultiDrawInstances=c}function f0(r,e,t,n){let i;function s(){if(i!==void 0)return i;if(e.has("EXT_texture_filter_anisotropic")===!0){const P=e.get("EXT_texture_filter_anisotropic");i=r.getParameter(P.MAX_TEXTURE_MAX_ANISOTROPY_EXT)}else i=0;return i}function a(P){return!(P!==Jt&&n.convert(P)!==r.getParameter(r.IMPLEMENTATION_COLOR_READ_FORMAT))}function l(P){const v=P===$t&&(e.has("EXT_color_buffer_half_float")||e.has("EXT_color_buffer_float"));return!(P!==Yt&&n.convert(P)!==r.getParameter(r.IMPLEMENTATION_COLOR_READ_TYPE)&&P!==an&&!v)}function c(P){if(P==="highp"){if(r.getShaderPrecisionFormat(r.VERTEX_SHADER,r.HIGH_FLOAT).precision>0&&r.getShaderPrecisionFormat(r.FRAGMENT_SHADER,r.HIGH_FLOAT).precision>0)return"highp";P="mediump"}return P==="mediump"&&r.getShaderPrecisionFormat(r.VERTEX_SHADER,r.MEDIUM_FLOAT).precision>0&&r.getShaderPrecisionFormat(r.FRAGMENT_SHADER,r.MEDIUM_FLOAT).precision>0?"mediump":"lowp"}let u=t.precision!==void 0?t.precision:"highp";const f=c(u);f!==u&&(we("WebGLRenderer:",u,"not supported, using",f,"instead."),u=f);const o=t.logarithmicDepthBuffer===!0,h=t.reversedDepthBuffer===!0&&e.has("EXT_clip_control"),d=r.getParameter(r.MAX_TEXTURE_IMAGE_UNITS),p=r.getParameter(r.MAX_VERTEX_TEXTURE_IMAGE_UNITS),_=r.getParameter(r.MAX_TEXTURE_SIZE),g=r.getParameter(r.MAX_CUBE_MAP_TEXTURE_SIZE),m=r.getParameter(r.MAX_VERTEX_ATTRIBS),x=r.getParameter(r.MAX_VERTEX_UNIFORM_VECTORS),M=r.getParameter(r.MAX_VARYING_VECTORS),S=r.getParameter(r.MAX_FRAGMENT_UNIFORM_VECTORS),E=r.getParameter(r.MAX_SAMPLES),T=r.getParameter(r.SAMPLES);return{isWebGL2:!0,getMaxAnisotropy:s,getMaxPrecision:c,textureFormatReadable:a,textureTypeReadable:l,precision:u,logarithmicDepthBuffer:o,reversedDepthBuffer:h,maxTextures:d,maxVertexTextures:p,maxTextureSize:_,maxCubemapSize:g,maxAttributes:m,maxVertexUniforms:x,maxVaryings:M,maxFragmentUniforms:S,maxSamples:E,samples:T}}function p0(r){const e=this;let t=null,n=0,i=!1,s=!1;const a=new vi,l=new Oe,c={value:null,needsUpdate:!1};this.uniform=c,this.numPlanes=0,this.numIntersection=0,this.init=function(o,h){const d=o.length!==0||h||n!==0||i;return i=h,n=o.length,d},this.beginShadows=function(){s=!0,f(null)},this.endShadows=function(){s=!1},this.setGlobalState=function(o,h){t=f(o,h,0)},this.setState=function(o,h,d){const p=o.clippingPlanes,_=o.clipIntersection,g=o.clipShadows,m=r.get(o);if(!i||p===null||p.length===0||s&&!g)s?f(null):u();else{const x=s?0:n,M=x*4;let S=m.clippingState||null;c.value=S,S=f(p,h,M,d);for(let E=0;E!==M;++E)S[E]=t[E];m.clippingState=S,this.numIntersection=_?this.numPlanes:0,this.numPlanes+=x}};function u(){c.value!==t&&(c.value=t,c.needsUpdate=n>0),e.numPlanes=n,e.numIntersection=0}function f(o,h,d,p){const _=o!==null?o.length:0;let g=null;if(_!==0){if(g=c.value,p!==!0||g===null){const m=d+_*4,x=h.matrixWorldInverse;l.getNormalMatrix(x),(g===null||g.length<m)&&(g=new Float32Array(m));for(let M=0,S=d;M!==_;++M,S+=4)a.copy(o[M]).applyMatrix4(x,l),a.normal.toArray(g,S),g[S+3]=a.constant}c.value=g,c.needsUpdate=!0}return e.numPlanes=_,e.numIntersection=0,g}}const oi=4,Qc=[.125,.215,.35,.446,.526,.582],Mi=20,m0=256,Es=new Qs,Jc=new le;let Ba=null,ka=0,za=0,Ga=!1;const g0=new R;class eh{constructor(e){this._renderer=e,this._pingPongRenderTarget=null,this._lodMax=0,this._cubeSize=0,this._sizeLods=[],this._sigmas=[],this._lodMeshes=[],this._backgroundBox=null,this._cubemapMaterial=null,this._equirectMaterial=null,this._blurMaterial=null,this._ggxMaterial=null}fromScene(e,t=0,n=.1,i=100,s={}){const{size:a=256,position:l=g0}=s;Ba=this._renderer.getRenderTarget(),ka=this._renderer.getActiveCubeFace(),za=this._renderer.getActiveMipmapLevel(),Ga=this._renderer.xr.enabled,this._renderer.xr.enabled=!1,this._setSize(a);const c=this._allocateTargets();return c.depthBuffer=!0,this._sceneToCubeUV(e,n,i,c,l),t>0&&this._blur(c,0,0,t),this._applyPMREM(c),this._cleanup(c),c}fromEquirectangular(e,t=null){return this._fromTexture(e,t)}fromCubemap(e,t=null){return this._fromTexture(e,t)}compileCubemapShader(){this._cubemapMaterial===null&&(this._cubemapMaterial=ih(),this._compileMaterial(this._cubemapMaterial))}compileEquirectangularShader(){this._equirectMaterial===null&&(this._equirectMaterial=nh(),this._compileMaterial(this._equirectMaterial))}dispose(){this._dispose(),this._cubemapMaterial!==null&&this._cubemapMaterial.dispose(),this._equirectMaterial!==null&&this._equirectMaterial.dispose(),this._backgroundBox!==null&&(this._backgroundBox.geometry.dispose(),this._backgroundBox.material.dispose())}_setSize(e){this._lodMax=Math.floor(Math.log2(e)),this._cubeSize=Math.pow(2,this._lodMax)}_dispose(){this._blurMaterial!==null&&this._blurMaterial.dispose(),this._ggxMaterial!==null&&this._ggxMaterial.dispose(),this._pingPongRenderTarget!==null&&this._pingPongRenderTarget.dispose();for(let e=0;e<this._lodMeshes.length;e++)this._lodMeshes[e].geometry.dispose()}_cleanup(e){this._renderer.setRenderTarget(Ba,ka,za),this._renderer.xr.enabled=Ga,e.scissorTest=!1,Gi(e,0,0,e.width,e.height)}_fromTexture(e,t){e.mapping===bi||e.mapping===ts?this._setSize(e.image.length===0?16:e.image[0].width||e.image[0].image.width):this._setSize(e.image.width/4),Ba=this._renderer.getRenderTarget(),ka=this._renderer.getActiveCubeFace(),za=this._renderer.getActiveMipmapLevel(),Ga=this._renderer.xr.enabled,this._renderer.xr.enabled=!1;const n=t||this._allocateTargets();return this._textureToCubeUV(e,n),this._applyPMREM(n),this._cleanup(n),n}_allocateTargets(){const e=3*Math.max(this._cubeSize,112),t=4*this._cubeSize,n={magFilter:_t,minFilter:_t,generateMipmaps:!1,type:$t,format:Jt,colorSpace:Xt,depthBuffer:!1},i=th(e,t,n);if(this._pingPongRenderTarget===null||this._pingPongRenderTarget.width!==e||this._pingPongRenderTarget.height!==t){this._pingPongRenderTarget!==null&&this._dispose(),this._pingPongRenderTarget=th(e,t,n);const{_lodMax:s}=this;({lodMeshes:this._lodMeshes,sizeLods:this._sizeLods,sigmas:this._sigmas}=_0(s)),this._blurMaterial=v0(s,e,t),this._ggxMaterial=x0(s,e,t)}return i}_compileMaterial(e){const t=new lt(new xt,e);this._renderer.compile(t,Es)}_sceneToCubeUV(e,t,n,i,s){const c=new Ht(90,1,t,n),u=[1,-1,1,1,1,1],f=[1,1,1,-1,-1,-1],o=this._renderer,h=o.autoClear,d=o.toneMapping;o.getClearColor(Jc),o.toneMapping=Rn,o.autoClear=!1,o.state.buffers.depth.getReversed()&&(o.setRenderTarget(i),o.clearDepth(),o.setRenderTarget(null)),this._backgroundBox===null&&(this._backgroundBox=new lt(new Cn,new Ke({name:"PMREM.Background",side:Wt,depthWrite:!1,depthTest:!1})));const _=this._backgroundBox,g=_.material;let m=!1;const x=e.background;x?x.isColor&&(g.color.copy(x),e.background=null,m=!0):(g.color.copy(Jc),m=!0);for(let M=0;M<6;M++){const S=M%3;S===0?(c.up.set(0,u[M],0),c.position.set(s.x,s.y,s.z),c.lookAt(s.x+f[M],s.y,s.z)):S===1?(c.up.set(0,0,u[M]),c.position.set(s.x,s.y,s.z),c.lookAt(s.x,s.y+f[M],s.z)):(c.up.set(0,u[M],0),c.position.set(s.x,s.y,s.z),c.lookAt(s.x,s.y,s.z+f[M]));const E=this._cubeSize;Gi(i,S*E,M>2?E:0,E,E),o.setRenderTarget(i),m&&o.render(_,c),o.render(e,c)}o.toneMapping=d,o.autoClear=h,e.background=x}_textureToCubeUV(e,t){const n=this._renderer,i=e.mapping===bi||e.mapping===ts;i?(this._cubemapMaterial===null&&(this._cubemapMaterial=ih()),this._cubemapMaterial.uniforms.flipEnvMap.value=e.isRenderTargetTexture===!1?-1:1):this._equirectMaterial===null&&(this._equirectMaterial=nh());const s=i?this._cubemapMaterial:this._equirectMaterial,a=this._lodMeshes[0];a.material=s;const l=s.uniforms;l.envMap.value=e;const c=this._cubeSize;Gi(t,0,0,3*c,2*c),n.setRenderTarget(t),n.render(a,Es)}_applyPMREM(e){const t=this._renderer,n=t.autoClear;t.autoClear=!1;const i=this._lodMeshes.length;for(let s=1;s<i;s++)this._applyGGXFilter(e,s-1,s);t.autoClear=n}_applyGGXFilter(e,t,n){const i=this._renderer,s=this._pingPongRenderTarget,a=this._ggxMaterial,l=this._lodMeshes[n];l.material=a;const c=a.uniforms,u=n/(this._lodMeshes.length-1),f=t/(this._lodMeshes.length-1),o=Math.sqrt(u*u-f*f),h=0+u*1.25,d=o*h,{_lodMax:p}=this,_=this._sizeLods[n],g=3*_*(n>p-oi?n-p+oi:0),m=4*(this._cubeSize-_);c.envMap.value=e.texture,c.roughness.value=d,c.mipInt.value=p-t,Gi(s,g,m,3*_,2*_),i.setRenderTarget(s),i.render(l,Es),c.envMap.value=s.texture,c.roughness.value=0,c.mipInt.value=p-n,Gi(e,g,m,3*_,2*_),i.setRenderTarget(e),i.render(l,Es)}_blur(e,t,n,i,s){const a=this._pingPongRenderTarget;this._halfBlur(e,a,t,n,i,"latitudinal",s),this._halfBlur(a,e,n,n,i,"longitudinal",s)}_halfBlur(e,t,n,i,s,a,l){const c=this._renderer,u=this._blurMaterial;a!=="latitudinal"&&a!=="longitudinal"&&Pe("blur direction must be either latitudinal or longitudinal!");const f=3,o=this._lodMeshes[i];o.material=u;const h=u.uniforms,d=this._sizeLods[n]-1,p=isFinite(s)?Math.PI/(2*d):2*Math.PI/(2*Mi-1),_=s/p,g=isFinite(s)?1+Math.floor(f*_):Mi;g>Mi&&we(`sigmaRadians, ${s}, is too large and will clip, as it requested ${g} samples when the maximum is set to ${Mi}`);const m=[];let x=0;for(let P=0;P<Mi;++P){const v=P/_,b=Math.exp(-v*v/2);m.push(b),P===0?x+=b:P<g&&(x+=2*b)}for(let P=0;P<m.length;P++)m[P]=m[P]/x;h.envMap.value=e.texture,h.samples.value=g,h.weights.value=m,h.latitudinal.value=a==="latitudinal",l&&(h.poleAxis.value=l);const{_lodMax:M}=this;h.dTheta.value=p,h.mipInt.value=M-n;const S=this._sizeLods[i],E=3*S*(i>M-oi?i-M+oi:0),T=4*(this._cubeSize-S);Gi(t,E,T,3*S,2*S),c.setRenderTarget(t),c.render(o,Es)}}function _0(r){const e=[],t=[],n=[];let i=r;const s=r-oi+1+Qc.length;for(let a=0;a<s;a++){const l=Math.pow(2,i);e.push(l);let c=1/l;a>r-oi?c=Qc[a-r+oi-1]:a===0&&(c=0),t.push(c);const u=1/(l-2),f=-u,o=1+u,h=[f,f,o,f,o,o,f,f,o,o,f,o],d=6,p=6,_=3,g=2,m=1,x=new Float32Array(_*p*d),M=new Float32Array(g*p*d),S=new Float32Array(m*p*d);for(let T=0;T<d;T++){const P=T%3*2/3-1,v=T>2?0:-1,b=[P,v,0,P+2/3,v,0,P+2/3,v+1,0,P,v,0,P+2/3,v+1,0,P,v+1,0];x.set(b,_*p*T),M.set(h,g*p*T);const U=[T,T,T,T,T,T];S.set(U,m*p*T)}const E=new xt;E.setAttribute("position",new mt(x,_)),E.setAttribute("uv",new mt(M,g)),E.setAttribute("faceIndex",new mt(S,m)),n.push(new lt(E,null)),i>oi&&i--}return{lodMeshes:n,sizeLods:e,sigmas:t}}function th(r,e,t){const n=new Kt(r,e,t);return n.texture.mapping=Jr,n.texture.name="PMREM.cubeUv",n.scissorTest=!0,n}function Gi(r,e,t,n,i){r.viewport.set(e,t,n,i),r.scissor.set(e,t,n,i)}function x0(r,e,t){return new Rt({name:"PMREMGGXConvolution",defines:{GGX_SAMPLES:m0,CUBEUV_TEXEL_WIDTH:1/e,CUBEUV_TEXEL_HEIGHT:1/t,CUBEUV_MAX_MIP:`${r}.0`},uniforms:{envMap:{value:null},roughness:{value:0},mipInt:{value:0}},vertexShader:ia(),fragmentShader:`

			precision highp float;
			precision highp int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform float roughness;
			uniform float mipInt;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			#define PI 3.14159265359

			// Van der Corput radical inverse
			float radicalInverse_VdC(uint bits) {
				bits = (bits << 16u) | (bits >> 16u);
				bits = ((bits & 0x55555555u) << 1u) | ((bits & 0xAAAAAAAAu) >> 1u);
				bits = ((bits & 0x33333333u) << 2u) | ((bits & 0xCCCCCCCCu) >> 2u);
				bits = ((bits & 0x0F0F0F0Fu) << 4u) | ((bits & 0xF0F0F0F0u) >> 4u);
				bits = ((bits & 0x00FF00FFu) << 8u) | ((bits & 0xFF00FF00u) >> 8u);
				return float(bits) * 2.3283064365386963e-10; // / 0x100000000
			}

			// Hammersley sequence
			vec2 hammersley(uint i, uint N) {
				return vec2(float(i) / float(N), radicalInverse_VdC(i));
			}

			// GGX VNDF importance sampling (Eric Heitz 2018)
			// "Sampling the GGX Distribution of Visible Normals"
			// https://jcgt.org/published/0007/04/01/
			vec3 importanceSampleGGX_VNDF(vec2 Xi, vec3 V, float roughness) {
				float alpha = roughness * roughness;

				// Section 4.1: Orthonormal basis
				vec3 T1 = vec3(1.0, 0.0, 0.0);
				vec3 T2 = cross(V, T1);

				// Section 4.2: Parameterization of projected area
				float r = sqrt(Xi.x);
				float phi = 2.0 * PI * Xi.y;
				float t1 = r * cos(phi);
				float t2 = r * sin(phi);
				float s = 0.5 * (1.0 + V.z);
				t2 = (1.0 - s) * sqrt(1.0 - t1 * t1) + s * t2;

				// Section 4.3: Reprojection onto hemisphere
				vec3 Nh = t1 * T1 + t2 * T2 + sqrt(max(0.0, 1.0 - t1 * t1 - t2 * t2)) * V;

				// Section 3.4: Transform back to ellipsoid configuration
				return normalize(vec3(alpha * Nh.x, alpha * Nh.y, max(0.0, Nh.z)));
			}

			void main() {
				vec3 N = normalize(vOutputDirection);
				vec3 V = N; // Assume view direction equals normal for pre-filtering

				vec3 prefilteredColor = vec3(0.0);
				float totalWeight = 0.0;

				// For very low roughness, just sample the environment directly
				if (roughness < 0.001) {
					gl_FragColor = vec4(bilinearCubeUV(envMap, N, mipInt), 1.0);
					return;
				}

				// Tangent space basis for VNDF sampling
				vec3 up = abs(N.z) < 0.999 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
				vec3 tangent = normalize(cross(up, N));
				vec3 bitangent = cross(N, tangent);

				for(uint i = 0u; i < uint(GGX_SAMPLES); i++) {
					vec2 Xi = hammersley(i, uint(GGX_SAMPLES));

					// For PMREM, V = N, so in tangent space V is always (0, 0, 1)
					vec3 H_tangent = importanceSampleGGX_VNDF(Xi, vec3(0.0, 0.0, 1.0), roughness);

					// Transform H back to world space
					vec3 H = normalize(tangent * H_tangent.x + bitangent * H_tangent.y + N * H_tangent.z);
					vec3 L = normalize(2.0 * dot(V, H) * H - V);

					float NdotL = max(dot(N, L), 0.0);

					if(NdotL > 0.0) {
						// Sample environment at fixed mip level
						// VNDF importance sampling handles the distribution filtering
						vec3 sampleColor = bilinearCubeUV(envMap, L, mipInt);

						// Weight by NdotL for the split-sum approximation
						// VNDF PDF naturally accounts for the visible microfacet distribution
						prefilteredColor += sampleColor * NdotL;
						totalWeight += NdotL;
					}
				}

				if (totalWeight > 0.0) {
					prefilteredColor = prefilteredColor / totalWeight;
				}

				gl_FragColor = vec4(prefilteredColor, 1.0);
			}
		`,blending:An,depthTest:!1,depthWrite:!1})}function v0(r,e,t){const n=new Float32Array(Mi),i=new R(0,1,0);return new Rt({name:"SphericalGaussianBlur",defines:{n:Mi,CUBEUV_TEXEL_WIDTH:1/e,CUBEUV_TEXEL_HEIGHT:1/t,CUBEUV_MAX_MIP:`${r}.0`},uniforms:{envMap:{value:null},samples:{value:1},weights:{value:n},latitudinal:{value:!1},dTheta:{value:0},mipInt:{value:0},poleAxis:{value:i}},vertexShader:ia(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;
			uniform int samples;
			uniform float weights[ n ];
			uniform bool latitudinal;
			uniform float dTheta;
			uniform float mipInt;
			uniform vec3 poleAxis;

			#define ENVMAP_TYPE_CUBE_UV
			#include <cube_uv_reflection_fragment>

			vec3 getSample( float theta, vec3 axis ) {

				float cosTheta = cos( theta );
				// Rodrigues' axis-angle rotation
				vec3 sampleDirection = vOutputDirection * cosTheta
					+ cross( axis, vOutputDirection ) * sin( theta )
					+ axis * dot( axis, vOutputDirection ) * ( 1.0 - cosTheta );

				return bilinearCubeUV( envMap, sampleDirection, mipInt );

			}

			void main() {

				vec3 axis = latitudinal ? poleAxis : cross( poleAxis, vOutputDirection );

				if ( all( equal( axis, vec3( 0.0 ) ) ) ) {

					axis = vec3( vOutputDirection.z, 0.0, - vOutputDirection.x );

				}

				axis = normalize( axis );

				gl_FragColor = vec4( 0.0, 0.0, 0.0, 1.0 );
				gl_FragColor.rgb += weights[ 0 ] * getSample( 0.0, axis );

				for ( int i = 1; i < n; i++ ) {

					if ( i >= samples ) {

						break;

					}

					float theta = dTheta * float( i );
					gl_FragColor.rgb += weights[ i ] * getSample( -1.0 * theta, axis );
					gl_FragColor.rgb += weights[ i ] * getSample( theta, axis );

				}

			}
		`,blending:An,depthTest:!1,depthWrite:!1})}function nh(){return new Rt({name:"EquirectangularToCubeUV",uniforms:{envMap:{value:null}},vertexShader:ia(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			varying vec3 vOutputDirection;

			uniform sampler2D envMap;

			#include <common>

			void main() {

				vec3 outputDirection = normalize( vOutputDirection );
				vec2 uv = equirectUv( outputDirection );

				gl_FragColor = vec4( texture2D ( envMap, uv ).rgb, 1.0 );

			}
		`,blending:An,depthTest:!1,depthWrite:!1})}function ih(){return new Rt({name:"CubemapToCubeUV",uniforms:{envMap:{value:null},flipEnvMap:{value:-1}},vertexShader:ia(),fragmentShader:`

			precision mediump float;
			precision mediump int;

			uniform float flipEnvMap;

			varying vec3 vOutputDirection;

			uniform samplerCube envMap;

			void main() {

				gl_FragColor = textureCube( envMap, vec3( flipEnvMap * vOutputDirection.x, vOutputDirection.yz ) );

			}
		`,blending:An,depthTest:!1,depthWrite:!1})}function ia(){return`

		precision mediump float;
		precision mediump int;

		attribute float faceIndex;

		varying vec3 vOutputDirection;

		// RH coordinate system; PMREM face-indexing convention
		vec3 getDirection( vec2 uv, float face ) {

			uv = 2.0 * uv - 1.0;

			vec3 direction = vec3( uv, 1.0 );

			if ( face == 0.0 ) {

				direction = direction.zyx; // ( 1, v, u ) pos x

			} else if ( face == 1.0 ) {

				direction = direction.xzy;
				direction.xz *= -1.0; // ( -u, 1, -v ) pos y

			} else if ( face == 2.0 ) {

				direction.x *= -1.0; // ( -u, v, 1 ) pos z

			} else if ( face == 3.0 ) {

				direction = direction.zyx;
				direction.xz *= -1.0; // ( -1, v, -u ) neg x

			} else if ( face == 4.0 ) {

				direction = direction.xzy;
				direction.xy *= -1.0; // ( -u, -1, v ) neg y

			} else if ( face == 5.0 ) {

				direction.z *= -1.0; // ( u, v, -1 ) neg z

			}

			return direction;

		}

		void main() {

			vOutputDirection = getDirection( uv, faceIndex );
			gl_Position = vec4( position, 1.0 );

		}
	`}class Bu extends Kt{constructor(e=1,t={}){super(e,e,t),this.isWebGLCubeRenderTarget=!0;const n={width:e,height:e,depth:1},i=[n,n,n,n,n,n];this.texture=new Au(i),this._setTextureOptions(t),this.texture.isRenderTargetTexture=!0}fromEquirectangularTexture(e,t){this.texture.type=t.type,this.texture.colorSpace=t.colorSpace,this.texture.generateMipmaps=t.generateMipmaps,this.texture.minFilter=t.minFilter,this.texture.magFilter=t.magFilter;const n={uniforms:{tEquirect:{value:null}},vertexShader:`

				varying vec3 vWorldDirection;

				vec3 transformDirection( in vec3 dir, in mat4 matrix ) {

					return normalize( ( matrix * vec4( dir, 0.0 ) ).xyz );

				}

				void main() {

					vWorldDirection = transformDirection( position, modelMatrix );

					#include <begin_vertex>
					#include <project_vertex>

				}
			`,fragmentShader:`

				uniform sampler2D tEquirect;

				varying vec3 vWorldDirection;

				#include <common>

				void main() {

					vec3 direction = normalize( vWorldDirection );

					vec2 sampleUV = equirectUv( direction );

					gl_FragColor = texture2D( tEquirect, sampleUV );

				}
			`},i=new Cn(5,5,5),s=new Rt({name:"CubemapFromEquirect",uniforms:as(n.uniforms),vertexShader:n.vertexShader,fragmentShader:n.fragmentShader,side:Wt,blending:An});s.uniforms.tEquirect.value=t;const a=new lt(i,s),l=t.minFilter;return t.minFilter===Vn&&(t.minFilter=_t),new mp(1,10,this).update(e,a),t.minFilter=l,a.geometry.dispose(),a.material.dispose(),this}clear(e,t=!0,n=!0,i=!0){const s=e.getRenderTarget();for(let a=0;a<6;a++)e.setRenderTarget(this,a),e.clear(t,n,i);e.setRenderTarget(s)}}function y0(r){let e=new WeakMap,t=new WeakMap,n=null;function i(h,d=!1){return h==null?null:d?a(h):s(h)}function s(h){if(h&&h.isTexture){const d=h.mapping;if(d===la||d===ca)if(e.has(h)){const p=e.get(h).texture;return l(p,h.mapping)}else{const p=h.image;if(p&&p.height>0){const _=new Bu(p.height);return _.fromEquirectangularTexture(r,h),e.set(h,_),h.addEventListener("dispose",u),l(_.texture,h.mapping)}else return null}}return h}function a(h){if(h&&h.isTexture){const d=h.mapping,p=d===la||d===ca,_=d===bi||d===ts;if(p||_){let g=t.get(h);const m=g!==void 0?g.texture.pmremVersion:0;if(h.isRenderTargetTexture&&h.pmremVersion!==m)return n===null&&(n=new eh(r)),g=p?n.fromEquirectangular(h,g):n.fromCubemap(h,g),g.texture.pmremVersion=h.pmremVersion,t.set(h,g),g.texture;if(g!==void 0)return g.texture;{const x=h.image;return p&&x&&x.height>0||_&&x&&c(x)?(n===null&&(n=new eh(r)),g=p?n.fromEquirectangular(h):n.fromCubemap(h),g.texture.pmremVersion=h.pmremVersion,t.set(h,g),h.addEventListener("dispose",f),g.texture):null}}}return h}function l(h,d){return d===la?h.mapping=bi:d===ca&&(h.mapping=ts),h}function c(h){let d=0;const p=6;for(let _=0;_<p;_++)h[_]!==void 0&&d++;return d===p}function u(h){const d=h.target;d.removeEventListener("dispose",u);const p=e.get(d);p!==void 0&&(e.delete(d),p.dispose())}function f(h){const d=h.target;d.removeEventListener("dispose",f);const p=t.get(d);p!==void 0&&(t.delete(d),p.dispose())}function o(){e=new WeakMap,t=new WeakMap,n!==null&&(n.dispose(),n=null)}return{get:i,dispose:o}}function M0(r){const e={};function t(n){if(e[n]!==void 0)return e[n];const i=r.getExtension(n);return e[n]=i,i}return{has:function(n){return t(n)!==null},init:function(){t("EXT_color_buffer_float"),t("WEBGL_clip_cull_distance"),t("OES_texture_float_linear"),t("EXT_color_buffer_half_float"),t("WEBGL_multisampled_render_to_texture"),t("WEBGL_render_shared_exponent")},get:function(n){const i=t(n);return i===null&&$r("WebGLRenderer: "+n+" extension not supported."),i}}}function S0(r,e,t,n){const i={},s=new WeakMap;function a(o){const h=o.target;h.index!==null&&e.remove(h.index);for(const p in h.attributes)e.remove(h.attributes[p]);h.removeEventListener("dispose",a),delete i[h.id];const d=s.get(h);d&&(e.remove(d),s.delete(h)),n.releaseStatesOfGeometry(h),h.isInstancedBufferGeometry===!0&&delete h._maxInstanceCount,t.memory.geometries--}function l(o,h){return i[h.id]===!0||(h.addEventListener("dispose",a),i[h.id]=!0,t.memory.geometries++),h}function c(o){const h=o.attributes;for(const d in h)e.update(h[d],r.ARRAY_BUFFER)}function u(o){const h=[],d=o.index,p=o.attributes.position;let _=0;if(p===void 0)return;if(d!==null){const x=d.array;_=d.version;for(let M=0,S=x.length;M<S;M+=3){const E=x[M+0],T=x[M+1],P=x[M+2];h.push(E,T,T,P,P,E)}}else{const x=p.array;_=p.version;for(let M=0,S=x.length/3-1;M<S;M+=3){const E=M+0,T=M+1,P=M+2;h.push(E,T,T,P,P,E)}}const g=new(p.count>=65535?bu:Su)(h,1);g.version=_;const m=s.get(o);m&&e.remove(m),s.set(o,g)}function f(o){const h=s.get(o);if(h){const d=o.index;d!==null&&h.version<d.version&&u(o)}else u(o);return s.get(o)}return{get:l,update:c,getWireframeAttribute:f}}function b0(r,e,t){let n;function i(h){n=h}let s,a;function l(h){s=h.type,a=h.bytesPerElement}function c(h,d){r.drawElements(n,d,s,h*a),t.update(d,n,1)}function u(h,d,p){p!==0&&(r.drawElementsInstanced(n,d,s,h*a,p),t.update(d,n,p))}function f(h,d,p){if(p===0)return;e.get("WEBGL_multi_draw").multiDrawElementsWEBGL(n,d,0,s,h,0,p);let g=0;for(let m=0;m<p;m++)g+=d[m];t.update(g,n,1)}function o(h,d,p,_){if(p===0)return;const g=e.get("WEBGL_multi_draw");if(g===null)for(let m=0;m<h.length;m++)u(h[m]/a,d[m],_[m]);else{g.multiDrawElementsInstancedWEBGL(n,d,0,s,h,0,_,0,p);let m=0;for(let x=0;x<p;x++)m+=d[x]*_[x];t.update(m,n,1)}}this.setMode=i,this.setIndex=l,this.render=c,this.renderInstances=u,this.renderMultiDraw=f,this.renderMultiDrawInstances=o}function w0(r){const e={geometries:0,textures:0},t={frame:0,calls:0,triangles:0,points:0,lines:0};function n(s,a,l){switch(t.calls++,a){case r.TRIANGLES:t.triangles+=l*(s/3);break;case r.LINES:t.lines+=l*(s/2);break;case r.LINE_STRIP:t.lines+=l*(s-1);break;case r.LINE_LOOP:t.lines+=l*s;break;case r.POINTS:t.points+=l*s;break;default:Pe("WebGLInfo: Unknown draw mode:",a);break}}function i(){t.calls=0,t.triangles=0,t.points=0,t.lines=0}return{memory:e,render:t,programs:null,autoReset:!0,reset:i,update:n}}function T0(r,e,t){const n=new WeakMap,i=new gt;function s(a,l,c){const u=a.morphTargetInfluences,f=l.morphAttributes.position||l.morphAttributes.normal||l.morphAttributes.color,o=f!==void 0?f.length:0;let h=n.get(l);if(h===void 0||h.count!==o){let b=function(){P.dispose(),n.delete(l),l.removeEventListener("dispose",b)};h!==void 0&&h.texture.dispose();const d=l.morphAttributes.position!==void 0,p=l.morphAttributes.normal!==void 0,_=l.morphAttributes.color!==void 0,g=l.morphAttributes.position||[],m=l.morphAttributes.normal||[],x=l.morphAttributes.color||[];let M=0;d===!0&&(M=1),p===!0&&(M=2),_===!0&&(M=3);let S=l.attributes.position.count*M,E=1;S>e.maxTextureSize&&(E=Math.ceil(S/e.maxTextureSize),S=e.maxTextureSize);const T=new Float32Array(S*E*4*o),P=new vu(T,S,E,o);P.type=an,P.needsUpdate=!0;const v=M*4;for(let U=0;U<o;U++){const C=g[U],D=m[U],O=x[U],B=S*E*4*U;for(let G=0;G<C.count;G++){const k=G*v;d===!0&&(i.fromBufferAttribute(C,G),T[B+k+0]=i.x,T[B+k+1]=i.y,T[B+k+2]=i.z,T[B+k+3]=0),p===!0&&(i.fromBufferAttribute(D,G),T[B+k+4]=i.x,T[B+k+5]=i.y,T[B+k+6]=i.z,T[B+k+7]=0),_===!0&&(i.fromBufferAttribute(O,G),T[B+k+8]=i.x,T[B+k+9]=i.y,T[B+k+10]=i.z,T[B+k+11]=O.itemSize===4?i.w:1)}}h={count:o,texture:P,size:new Ee(S,E)},n.set(l,h),l.addEventListener("dispose",b)}if(a.isInstancedMesh===!0&&a.morphTexture!==null)c.getUniforms().setValue(r,"morphTexture",a.morphTexture,t);else{let d=0;for(let _=0;_<u.length;_++)d+=u[_];const p=l.morphTargetsRelative?1:1-d;c.getUniforms().setValue(r,"morphTargetBaseInfluence",p),c.getUniforms().setValue(r,"morphTargetInfluences",u)}c.getUniforms().setValue(r,"morphTargetsTexture",h.texture,t),c.getUniforms().setValue(r,"morphTargetsTextureSize",h.size)}return{update:s}}function E0(r,e,t,n,i){let s=new WeakMap;function a(u){const f=i.render.frame,o=u.geometry,h=e.get(u,o);if(s.get(h)!==f&&(e.update(h),s.set(h,f)),u.isInstancedMesh&&(u.hasEventListener("dispose",c)===!1&&u.addEventListener("dispose",c),s.get(u)!==f&&(t.update(u.instanceMatrix,r.ARRAY_BUFFER),u.instanceColor!==null&&t.update(u.instanceColor,r.ARRAY_BUFFER),s.set(u,f))),u.isSkinnedMesh){const d=u.skeleton;s.get(d)!==f&&(d.update(),s.set(d,f))}return h}function l(){s=new WeakMap}function c(u){const f=u.target;f.removeEventListener("dispose",c),n.releaseStatesOfObject(f),t.remove(f.instanceMatrix),f.instanceColor!==null&&t.remove(f.instanceColor)}return{update:a,dispose:l}}const A0={[fl]:"LINEAR_TONE_MAPPING",[pl]:"REINHARD_TONE_MAPPING",[ml]:"CINEON_TONE_MAPPING",[Qr]:"ACES_FILMIC_TONE_MAPPING",[_l]:"AGX_TONE_MAPPING",[xl]:"NEUTRAL_TONE_MAPPING",[gl]:"CUSTOM_TONE_MAPPING"};function R0(r,e,t,n,i){const s=new Kt(e,t,{type:r,depthBuffer:n,stencilBuffer:i}),a=new Kt(e,t,{type:$t,depthBuffer:!1,stencilBuffer:!1}),l=new xt;l.setAttribute("position",new st([-1,3,0,-1,-1,0,3,-1,0],3)),l.setAttribute("uv",new st([0,2,0,0,2,0],2));const c=new Pu({uniforms:{tDiffuse:{value:null}},vertexShader:`
			precision highp float;

			uniform mat4 modelViewMatrix;
			uniform mat4 projectionMatrix;

			attribute vec3 position;
			attribute vec2 uv;

			varying vec2 vUv;

			void main() {
				vUv = uv;
				gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );
			}`,fragmentShader:`
			precision highp float;

			uniform sampler2D tDiffuse;

			varying vec2 vUv;

			#include <tonemapping_pars_fragment>
			#include <colorspace_pars_fragment>

			void main() {
				gl_FragColor = texture2D( tDiffuse, vUv );

				#ifdef LINEAR_TONE_MAPPING
					gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );
				#elif defined( REINHARD_TONE_MAPPING )
					gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );
				#elif defined( CINEON_TONE_MAPPING )
					gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );
				#elif defined( ACES_FILMIC_TONE_MAPPING )
					gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );
				#elif defined( AGX_TONE_MAPPING )
					gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );
				#elif defined( NEUTRAL_TONE_MAPPING )
					gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );
				#elif defined( CUSTOM_TONE_MAPPING )
					gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );
				#endif

				#ifdef SRGB_TRANSFER
					gl_FragColor = sRGBTransferOETF( gl_FragColor );
				#endif
			}`,depthTest:!1,depthWrite:!1}),u=new lt(l,c),f=new Qs(-1,1,1,-1,0,1);let o=null,h=null,d=!1,p,_=null,g=[],m=!1;this.setSize=function(x,M){s.setSize(x,M),a.setSize(x,M);for(let S=0;S<g.length;S++){const E=g[S];E.setSize&&E.setSize(x,M)}},this.setEffects=function(x){g=x,m=g.length>0&&g[0].isRenderPass===!0;const M=s.width,S=s.height;for(let E=0;E<g.length;E++){const T=g[E];T.setSize&&T.setSize(M,S)}},this.begin=function(x,M){if(d||x.toneMapping===Rn&&g.length===0)return!1;if(_=M,M!==null){const S=M.width,E=M.height;(s.width!==S||s.height!==E)&&this.setSize(S,E)}return m===!1&&x.setRenderTarget(s),p=x.toneMapping,x.toneMapping=Rn,!0},this.hasRenderPass=function(){return m},this.end=function(x,M){x.toneMapping=p,d=!0;let S=s,E=a;for(let T=0;T<g.length;T++){const P=g[T];if(P.enabled!==!1&&(P.render(x,E,S,M),P.needsSwap!==!1)){const v=S;S=E,E=v}}if(o!==x.outputColorSpace||h!==x.toneMapping){o=x.outputColorSpace,h=x.toneMapping,c.defines={},We.getTransfer(o)===Je&&(c.defines.SRGB_TRANSFER="");const T=A0[h];T&&(c.defines[T]=""),c.needsUpdate=!0}c.uniforms.tDiffuse.value=S.texture,x.setRenderTarget(_),x.render(u,f),_=null,d=!1},this.isCompositing=function(){return d},this.dispose=function(){s.dispose(),a.dispose(),l.dispose(),c.dispose()}}const ku=new Ct,tl=new Ks(1,1),zu=new vu,Gu=new gf,Vu=new Au,sh=[],rh=[],ah=new Float32Array(16),oh=new Float32Array(9),lh=new Float32Array(4);function _s(r,e,t){const n=r[0];if(n<=0||n>0)return r;const i=e*t;let s=sh[i];if(s===void 0&&(s=new Float32Array(i),sh[i]=s),e!==0){n.toArray(s,0);for(let a=1,l=0;a!==e;++a)l+=t,r[a].toArray(s,l)}return s}function Pt(r,e){if(r.length!==e.length)return!1;for(let t=0,n=r.length;t<n;t++)if(r[t]!==e[t])return!1;return!0}function It(r,e){for(let t=0,n=e.length;t<n;t++)r[t]=e[t]}function sa(r,e){let t=rh[e];t===void 0&&(t=new Int32Array(e),rh[e]=t);for(let n=0;n!==e;++n)t[n]=r.allocateTextureUnit();return t}function C0(r,e){const t=this.cache;t[0]!==e&&(r.uniform1f(this.addr,e),t[0]=e)}function P0(r,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(r.uniform2f(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Pt(t,e))return;r.uniform2fv(this.addr,e),It(t,e)}}function I0(r,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(r.uniform3f(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else if(e.r!==void 0)(t[0]!==e.r||t[1]!==e.g||t[2]!==e.b)&&(r.uniform3f(this.addr,e.r,e.g,e.b),t[0]=e.r,t[1]=e.g,t[2]=e.b);else{if(Pt(t,e))return;r.uniform3fv(this.addr,e),It(t,e)}}function L0(r,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(r.uniform4f(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Pt(t,e))return;r.uniform4fv(this.addr,e),It(t,e)}}function D0(r,e){const t=this.cache,n=e.elements;if(n===void 0){if(Pt(t,e))return;r.uniformMatrix2fv(this.addr,!1,e),It(t,e)}else{if(Pt(t,n))return;lh.set(n),r.uniformMatrix2fv(this.addr,!1,lh),It(t,n)}}function N0(r,e){const t=this.cache,n=e.elements;if(n===void 0){if(Pt(t,e))return;r.uniformMatrix3fv(this.addr,!1,e),It(t,e)}else{if(Pt(t,n))return;oh.set(n),r.uniformMatrix3fv(this.addr,!1,oh),It(t,n)}}function F0(r,e){const t=this.cache,n=e.elements;if(n===void 0){if(Pt(t,e))return;r.uniformMatrix4fv(this.addr,!1,e),It(t,e)}else{if(Pt(t,n))return;ah.set(n),r.uniformMatrix4fv(this.addr,!1,ah),It(t,n)}}function U0(r,e){const t=this.cache;t[0]!==e&&(r.uniform1i(this.addr,e),t[0]=e)}function O0(r,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(r.uniform2i(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Pt(t,e))return;r.uniform2iv(this.addr,e),It(t,e)}}function B0(r,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(r.uniform3i(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Pt(t,e))return;r.uniform3iv(this.addr,e),It(t,e)}}function k0(r,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(r.uniform4i(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Pt(t,e))return;r.uniform4iv(this.addr,e),It(t,e)}}function z0(r,e){const t=this.cache;t[0]!==e&&(r.uniform1ui(this.addr,e),t[0]=e)}function G0(r,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y)&&(r.uniform2ui(this.addr,e.x,e.y),t[0]=e.x,t[1]=e.y);else{if(Pt(t,e))return;r.uniform2uiv(this.addr,e),It(t,e)}}function V0(r,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z)&&(r.uniform3ui(this.addr,e.x,e.y,e.z),t[0]=e.x,t[1]=e.y,t[2]=e.z);else{if(Pt(t,e))return;r.uniform3uiv(this.addr,e),It(t,e)}}function H0(r,e){const t=this.cache;if(e.x!==void 0)(t[0]!==e.x||t[1]!==e.y||t[2]!==e.z||t[3]!==e.w)&&(r.uniform4ui(this.addr,e.x,e.y,e.z,e.w),t[0]=e.x,t[1]=e.y,t[2]=e.z,t[3]=e.w);else{if(Pt(t,e))return;r.uniform4uiv(this.addr,e),It(t,e)}}function W0(r,e,t){const n=this.cache,i=t.allocateTextureUnit();n[0]!==i&&(r.uniform1i(this.addr,i),n[0]=i);let s;this.type===r.SAMPLER_2D_SHADOW?(tl.compareFunction=t.isReversedDepthBuffer()?Al:El,s=tl):s=ku,t.setTexture2D(e||s,i)}function X0(r,e,t){const n=this.cache,i=t.allocateTextureUnit();n[0]!==i&&(r.uniform1i(this.addr,i),n[0]=i),t.setTexture3D(e||Gu,i)}function q0(r,e,t){const n=this.cache,i=t.allocateTextureUnit();n[0]!==i&&(r.uniform1i(this.addr,i),n[0]=i),t.setTextureCube(e||Vu,i)}function Y0(r,e,t){const n=this.cache,i=t.allocateTextureUnit();n[0]!==i&&(r.uniform1i(this.addr,i),n[0]=i),t.setTexture2DArray(e||zu,i)}function $0(r){switch(r){case 5126:return C0;case 35664:return P0;case 35665:return I0;case 35666:return L0;case 35674:return D0;case 35675:return N0;case 35676:return F0;case 5124:case 35670:return U0;case 35667:case 35671:return O0;case 35668:case 35672:return B0;case 35669:case 35673:return k0;case 5125:return z0;case 36294:return G0;case 36295:return V0;case 36296:return H0;case 35678:case 36198:case 36298:case 36306:case 35682:return W0;case 35679:case 36299:case 36307:return X0;case 35680:case 36300:case 36308:case 36293:return q0;case 36289:case 36303:case 36311:case 36292:return Y0}}function K0(r,e){r.uniform1fv(this.addr,e)}function j0(r,e){const t=_s(e,this.size,2);r.uniform2fv(this.addr,t)}function Z0(r,e){const t=_s(e,this.size,3);r.uniform3fv(this.addr,t)}function Q0(r,e){const t=_s(e,this.size,4);r.uniform4fv(this.addr,t)}function J0(r,e){const t=_s(e,this.size,4);r.uniformMatrix2fv(this.addr,!1,t)}function e_(r,e){const t=_s(e,this.size,9);r.uniformMatrix3fv(this.addr,!1,t)}function t_(r,e){const t=_s(e,this.size,16);r.uniformMatrix4fv(this.addr,!1,t)}function n_(r,e){r.uniform1iv(this.addr,e)}function i_(r,e){r.uniform2iv(this.addr,e)}function s_(r,e){r.uniform3iv(this.addr,e)}function r_(r,e){r.uniform4iv(this.addr,e)}function a_(r,e){r.uniform1uiv(this.addr,e)}function o_(r,e){r.uniform2uiv(this.addr,e)}function l_(r,e){r.uniform3uiv(this.addr,e)}function c_(r,e){r.uniform4uiv(this.addr,e)}function h_(r,e,t){const n=this.cache,i=e.length,s=sa(t,i);Pt(n,s)||(r.uniform1iv(this.addr,s),It(n,s));let a;this.type===r.SAMPLER_2D_SHADOW?a=tl:a=ku;for(let l=0;l!==i;++l)t.setTexture2D(e[l]||a,s[l])}function u_(r,e,t){const n=this.cache,i=e.length,s=sa(t,i);Pt(n,s)||(r.uniform1iv(this.addr,s),It(n,s));for(let a=0;a!==i;++a)t.setTexture3D(e[a]||Gu,s[a])}function d_(r,e,t){const n=this.cache,i=e.length,s=sa(t,i);Pt(n,s)||(r.uniform1iv(this.addr,s),It(n,s));for(let a=0;a!==i;++a)t.setTextureCube(e[a]||Vu,s[a])}function f_(r,e,t){const n=this.cache,i=e.length,s=sa(t,i);Pt(n,s)||(r.uniform1iv(this.addr,s),It(n,s));for(let a=0;a!==i;++a)t.setTexture2DArray(e[a]||zu,s[a])}function p_(r){switch(r){case 5126:return K0;case 35664:return j0;case 35665:return Z0;case 35666:return Q0;case 35674:return J0;case 35675:return e_;case 35676:return t_;case 5124:case 35670:return n_;case 35667:case 35671:return i_;case 35668:case 35672:return s_;case 35669:case 35673:return r_;case 5125:return a_;case 36294:return o_;case 36295:return l_;case 36296:return c_;case 35678:case 36198:case 36298:case 36306:case 35682:return h_;case 35679:case 36299:case 36307:return u_;case 35680:case 36300:case 36308:case 36293:return d_;case 36289:case 36303:case 36311:case 36292:return f_}}class m_{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.setValue=$0(t.type)}}class g_{constructor(e,t,n){this.id=e,this.addr=n,this.cache=[],this.type=t.type,this.size=t.size,this.setValue=p_(t.type)}}class __{constructor(e){this.id=e,this.seq=[],this.map={}}setValue(e,t,n){const i=this.seq;for(let s=0,a=i.length;s!==a;++s){const l=i[s];l.setValue(e,t[l.id],n)}}}const Va=/(\w+)(\])?(\[|\.)?/g;function ch(r,e){r.seq.push(e),r.map[e.id]=e}function x_(r,e,t){const n=r.name,i=n.length;for(Va.lastIndex=0;;){const s=Va.exec(n),a=Va.lastIndex;let l=s[1];const c=s[2]==="]",u=s[3];if(c&&(l=l|0),u===void 0||u==="["&&a+2===i){ch(t,u===void 0?new m_(l,r,e):new g_(l,r,e));break}else{let o=t.map[l];o===void 0&&(o=new __(l),ch(t,o)),t=o}}}class Vr{constructor(e,t){this.seq=[],this.map={};const n=e.getProgramParameter(t,e.ACTIVE_UNIFORMS);for(let a=0;a<n;++a){const l=e.getActiveUniform(t,a),c=e.getUniformLocation(t,l.name);x_(l,c,this)}const i=[],s=[];for(const a of this.seq)a.type===e.SAMPLER_2D_SHADOW||a.type===e.SAMPLER_CUBE_SHADOW||a.type===e.SAMPLER_2D_ARRAY_SHADOW?i.push(a):s.push(a);i.length>0&&(this.seq=i.concat(s))}setValue(e,t,n,i){const s=this.map[t];s!==void 0&&s.setValue(e,n,i)}setOptional(e,t,n){const i=t[n];i!==void 0&&this.setValue(e,n,i)}static upload(e,t,n,i){for(let s=0,a=t.length;s!==a;++s){const l=t[s],c=n[l.id];c.needsUpdate!==!1&&l.setValue(e,c.value,i)}}static seqWithValue(e,t){const n=[];for(let i=0,s=e.length;i!==s;++i){const a=e[i];a.id in t&&n.push(a)}return n}}function hh(r,e,t){const n=r.createShader(e);return r.shaderSource(n,t),r.compileShader(n),n}const v_=37297;let y_=0;function M_(r,e){const t=r.split(`
`),n=[],i=Math.max(e-6,0),s=Math.min(e+6,t.length);for(let a=i;a<s;a++){const l=a+1;n.push(`${l===e?">":" "} ${l}: ${t[a]}`)}return n.join(`
`)}const uh=new Oe;function S_(r){We._getMatrix(uh,We.workingColorSpace,r);const e=`mat3( ${uh.elements.map(t=>t.toFixed(4))} )`;switch(We.getTransfer(r)){case qr:return[e,"LinearTransferOETF"];case Je:return[e,"sRGBTransferOETF"];default:return we("WebGLProgram: Unsupported color space: ",r),[e,"LinearTransferOETF"]}}function dh(r,e,t){const n=r.getShaderParameter(e,r.COMPILE_STATUS),s=(r.getShaderInfoLog(e)||"").trim();if(n&&s==="")return"";const a=/ERROR: 0:(\d+)/.exec(s);if(a){const l=parseInt(a[1]);return t.toUpperCase()+`

`+s+`

`+M_(r.getShaderSource(e),l)}else return s}function b_(r,e){const t=S_(e);return[`vec4 ${r}( vec4 value ) {`,`	return ${t[1]}( vec4( value.rgb * ${t[0]}, value.a ) );`,"}"].join(`
`)}const w_={[fl]:"Linear",[pl]:"Reinhard",[ml]:"Cineon",[Qr]:"ACESFilmic",[_l]:"AgX",[xl]:"Neutral",[gl]:"Custom"};function T_(r,e){const t=w_[e];return t===void 0?(we("WebGLProgram: Unsupported toneMapping:",e),"vec3 "+r+"( vec3 color ) { return LinearToneMapping( color ); }"):"vec3 "+r+"( vec3 color ) { return "+t+"ToneMapping( color ); }"}const Rr=new R;function E_(){We.getLuminanceCoefficients(Rr);const r=Rr.x.toFixed(4),e=Rr.y.toFixed(4),t=Rr.z.toFixed(4);return["float luminance( const in vec3 rgb ) {",`	const vec3 weights = vec3( ${r}, ${e}, ${t} );`,"	return dot( weights, rgb );","}"].join(`
`)}function A_(r){return[r.extensionClipCullDistance?"#extension GL_ANGLE_clip_cull_distance : require":"",r.extensionMultiDraw?"#extension GL_ANGLE_multi_draw : require":""].filter(Fs).join(`
`)}function R_(r){const e=[];for(const t in r){const n=r[t];n!==!1&&e.push("#define "+t+" "+n)}return e.join(`
`)}function C_(r,e){const t={},n=r.getProgramParameter(e,r.ACTIVE_ATTRIBUTES);for(let i=0;i<n;i++){const s=r.getActiveAttrib(e,i),a=s.name;let l=1;s.type===r.FLOAT_MAT2&&(l=2),s.type===r.FLOAT_MAT3&&(l=3),s.type===r.FLOAT_MAT4&&(l=4),t[a]={type:s.type,location:r.getAttribLocation(e,a),locationSize:l}}return t}function Fs(r){return r!==""}function fh(r,e){const t=e.numSpotLightShadows+e.numSpotLightMaps-e.numSpotLightShadowsWithMaps;return r.replace(/NUM_DIR_LIGHTS/g,e.numDirLights).replace(/NUM_SPOT_LIGHTS/g,e.numSpotLights).replace(/NUM_SPOT_LIGHT_MAPS/g,e.numSpotLightMaps).replace(/NUM_SPOT_LIGHT_COORDS/g,t).replace(/NUM_RECT_AREA_LIGHTS/g,e.numRectAreaLights).replace(/NUM_POINT_LIGHTS/g,e.numPointLights).replace(/NUM_HEMI_LIGHTS/g,e.numHemiLights).replace(/NUM_DIR_LIGHT_SHADOWS/g,e.numDirLightShadows).replace(/NUM_SPOT_LIGHT_SHADOWS_WITH_MAPS/g,e.numSpotLightShadowsWithMaps).replace(/NUM_SPOT_LIGHT_SHADOWS/g,e.numSpotLightShadows).replace(/NUM_POINT_LIGHT_SHADOWS/g,e.numPointLightShadows)}function ph(r,e){return r.replace(/NUM_CLIPPING_PLANES/g,e.numClippingPlanes).replace(/UNION_CLIPPING_PLANES/g,e.numClippingPlanes-e.numClipIntersection)}const P_=/^[ \t]*#include +<([\w\d./]+)>/gm;function nl(r){return r.replace(P_,L_)}const I_=new Map;function L_(r,e){let t=Be[e];if(t===void 0){const n=I_.get(e);if(n!==void 0)t=Be[n],we('WebGLRenderer: Shader chunk "%s" has been deprecated. Use "%s" instead.',e,n);else throw new Error("Can not resolve #include <"+e+">")}return nl(t)}const D_=/#pragma unroll_loop_start\s+for\s*\(\s*int\s+i\s*=\s*(\d+)\s*;\s*i\s*<\s*(\d+)\s*;\s*i\s*\+\+\s*\)\s*{([\s\S]+?)}\s+#pragma unroll_loop_end/g;function mh(r){return r.replace(D_,N_)}function N_(r,e,t,n){let i="";for(let s=parseInt(e);s<parseInt(t);s++)i+=n.replace(/\[\s*i\s*\]/g,"[ "+s+" ]").replace(/UNROLLED_LOOP_INDEX/g,s);return i}function gh(r){let e=`precision ${r.precision} float;
	precision ${r.precision} int;
	precision ${r.precision} sampler2D;
	precision ${r.precision} samplerCube;
	precision ${r.precision} sampler3D;
	precision ${r.precision} sampler2DArray;
	precision ${r.precision} sampler2DShadow;
	precision ${r.precision} samplerCubeShadow;
	precision ${r.precision} sampler2DArrayShadow;
	precision ${r.precision} isampler2D;
	precision ${r.precision} isampler3D;
	precision ${r.precision} isamplerCube;
	precision ${r.precision} isampler2DArray;
	precision ${r.precision} usampler2D;
	precision ${r.precision} usampler3D;
	precision ${r.precision} usamplerCube;
	precision ${r.precision} usampler2DArray;
	`;return r.precision==="highp"?e+=`
#define HIGH_PRECISION`:r.precision==="mediump"?e+=`
#define MEDIUM_PRECISION`:r.precision==="lowp"&&(e+=`
#define LOW_PRECISION`),e}const F_={[Os]:"SHADOWMAP_TYPE_PCF",[Ds]:"SHADOWMAP_TYPE_VSM"};function U_(r){return F_[r.shadowMapType]||"SHADOWMAP_TYPE_BASIC"}const O_={[bi]:"ENVMAP_TYPE_CUBE",[ts]:"ENVMAP_TYPE_CUBE",[Jr]:"ENVMAP_TYPE_CUBE_UV"};function B_(r){return r.envMap===!1?"ENVMAP_TYPE_CUBE":O_[r.envMapMode]||"ENVMAP_TYPE_CUBE"}const k_={[ts]:"ENVMAP_MODE_REFRACTION"};function z_(r){return r.envMap===!1?"ENVMAP_MODE_REFLECTION":k_[r.envMapMode]||"ENVMAP_MODE_REFLECTION"}const G_={[dl]:"ENVMAP_BLENDING_MULTIPLY",[Pd]:"ENVMAP_BLENDING_MIX",[Id]:"ENVMAP_BLENDING_ADD"};function V_(r){return r.envMap===!1?"ENVMAP_BLENDING_NONE":G_[r.combine]||"ENVMAP_BLENDING_NONE"}function H_(r){const e=r.envMapCubeUVHeight;if(e===null)return null;const t=Math.log2(e)-2,n=1/e;return{texelWidth:1/(3*Math.max(Math.pow(2,t),112)),texelHeight:n,maxMip:t}}function W_(r,e,t,n){const i=r.getContext(),s=t.defines;let a=t.vertexShader,l=t.fragmentShader;const c=U_(t),u=B_(t),f=z_(t),o=V_(t),h=H_(t),d=A_(t),p=R_(s),_=i.createProgram();let g,m,x=t.glslVersion?"#version "+t.glslVersion+`
`:"";t.isRawShaderMaterial?(g=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,p].filter(Fs).join(`
`),g.length>0&&(g+=`
`),m=["#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,p].filter(Fs).join(`
`),m.length>0&&(m+=`
`)):(g=[gh(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,p,t.extensionClipCullDistance?"#define USE_CLIP_DISTANCE":"",t.batching?"#define USE_BATCHING":"",t.batchingColor?"#define USE_BATCHING_COLOR":"",t.instancing?"#define USE_INSTANCING":"",t.instancingColor?"#define USE_INSTANCING_COLOR":"",t.instancingMorph?"#define USE_INSTANCING_MORPH":"",t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.map?"#define USE_MAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+f:"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.displacementMap?"#define USE_DISPLACEMENTMAP":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.mapUv?"#define MAP_UV "+t.mapUv:"",t.alphaMapUv?"#define ALPHAMAP_UV "+t.alphaMapUv:"",t.lightMapUv?"#define LIGHTMAP_UV "+t.lightMapUv:"",t.aoMapUv?"#define AOMAP_UV "+t.aoMapUv:"",t.emissiveMapUv?"#define EMISSIVEMAP_UV "+t.emissiveMapUv:"",t.bumpMapUv?"#define BUMPMAP_UV "+t.bumpMapUv:"",t.normalMapUv?"#define NORMALMAP_UV "+t.normalMapUv:"",t.displacementMapUv?"#define DISPLACEMENTMAP_UV "+t.displacementMapUv:"",t.metalnessMapUv?"#define METALNESSMAP_UV "+t.metalnessMapUv:"",t.roughnessMapUv?"#define ROUGHNESSMAP_UV "+t.roughnessMapUv:"",t.anisotropyMapUv?"#define ANISOTROPYMAP_UV "+t.anisotropyMapUv:"",t.clearcoatMapUv?"#define CLEARCOATMAP_UV "+t.clearcoatMapUv:"",t.clearcoatNormalMapUv?"#define CLEARCOAT_NORMALMAP_UV "+t.clearcoatNormalMapUv:"",t.clearcoatRoughnessMapUv?"#define CLEARCOAT_ROUGHNESSMAP_UV "+t.clearcoatRoughnessMapUv:"",t.iridescenceMapUv?"#define IRIDESCENCEMAP_UV "+t.iridescenceMapUv:"",t.iridescenceThicknessMapUv?"#define IRIDESCENCE_THICKNESSMAP_UV "+t.iridescenceThicknessMapUv:"",t.sheenColorMapUv?"#define SHEEN_COLORMAP_UV "+t.sheenColorMapUv:"",t.sheenRoughnessMapUv?"#define SHEEN_ROUGHNESSMAP_UV "+t.sheenRoughnessMapUv:"",t.specularMapUv?"#define SPECULARMAP_UV "+t.specularMapUv:"",t.specularColorMapUv?"#define SPECULAR_COLORMAP_UV "+t.specularColorMapUv:"",t.specularIntensityMapUv?"#define SPECULAR_INTENSITYMAP_UV "+t.specularIntensityMapUv:"",t.transmissionMapUv?"#define TRANSMISSIONMAP_UV "+t.transmissionMapUv:"",t.thicknessMapUv?"#define THICKNESSMAP_UV "+t.thicknessMapUv:"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors?"#define USE_COLOR":"",t.vertexAlphas?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.flatShading?"#define FLAT_SHADED":"",t.skinning?"#define USE_SKINNING":"",t.morphTargets?"#define USE_MORPHTARGETS":"",t.morphNormals&&t.flatShading===!1?"#define USE_MORPHNORMALS":"",t.morphColors?"#define USE_MORPHCOLORS":"",t.morphTargetsCount>0?"#define MORPHTARGETS_TEXTURE_STRIDE "+t.morphTextureStride:"",t.morphTargetsCount>0?"#define MORPHTARGETS_COUNT "+t.morphTargetsCount:"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+c:"",t.sizeAttenuation?"#define USE_SIZEATTENUATION":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 modelMatrix;","uniform mat4 modelViewMatrix;","uniform mat4 projectionMatrix;","uniform mat4 viewMatrix;","uniform mat3 normalMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;","#ifdef USE_INSTANCING","	attribute mat4 instanceMatrix;","#endif","#ifdef USE_INSTANCING_COLOR","	attribute vec3 instanceColor;","#endif","#ifdef USE_INSTANCING_MORPH","	uniform sampler2D morphTexture;","#endif","attribute vec3 position;","attribute vec3 normal;","attribute vec2 uv;","#ifdef USE_UV1","	attribute vec2 uv1;","#endif","#ifdef USE_UV2","	attribute vec2 uv2;","#endif","#ifdef USE_UV3","	attribute vec2 uv3;","#endif","#ifdef USE_TANGENT","	attribute vec4 tangent;","#endif","#if defined( USE_COLOR_ALPHA )","	attribute vec4 color;","#elif defined( USE_COLOR )","	attribute vec3 color;","#endif","#ifdef USE_SKINNING","	attribute vec4 skinIndex;","	attribute vec4 skinWeight;","#endif",`
`].filter(Fs).join(`
`),m=[gh(t),"#define SHADER_TYPE "+t.shaderType,"#define SHADER_NAME "+t.shaderName,p,t.useFog&&t.fog?"#define USE_FOG":"",t.useFog&&t.fogExp2?"#define FOG_EXP2":"",t.alphaToCoverage?"#define ALPHA_TO_COVERAGE":"",t.map?"#define USE_MAP":"",t.matcap?"#define USE_MATCAP":"",t.envMap?"#define USE_ENVMAP":"",t.envMap?"#define "+u:"",t.envMap?"#define "+f:"",t.envMap?"#define "+o:"",h?"#define CUBEUV_TEXEL_WIDTH "+h.texelWidth:"",h?"#define CUBEUV_TEXEL_HEIGHT "+h.texelHeight:"",h?"#define CUBEUV_MAX_MIP "+h.maxMip+".0":"",t.lightMap?"#define USE_LIGHTMAP":"",t.aoMap?"#define USE_AOMAP":"",t.bumpMap?"#define USE_BUMPMAP":"",t.normalMap?"#define USE_NORMALMAP":"",t.normalMapObjectSpace?"#define USE_NORMALMAP_OBJECTSPACE":"",t.normalMapTangentSpace?"#define USE_NORMALMAP_TANGENTSPACE":"",t.emissiveMap?"#define USE_EMISSIVEMAP":"",t.anisotropy?"#define USE_ANISOTROPY":"",t.anisotropyMap?"#define USE_ANISOTROPYMAP":"",t.clearcoat?"#define USE_CLEARCOAT":"",t.clearcoatMap?"#define USE_CLEARCOATMAP":"",t.clearcoatRoughnessMap?"#define USE_CLEARCOAT_ROUGHNESSMAP":"",t.clearcoatNormalMap?"#define USE_CLEARCOAT_NORMALMAP":"",t.dispersion?"#define USE_DISPERSION":"",t.iridescence?"#define USE_IRIDESCENCE":"",t.iridescenceMap?"#define USE_IRIDESCENCEMAP":"",t.iridescenceThicknessMap?"#define USE_IRIDESCENCE_THICKNESSMAP":"",t.specularMap?"#define USE_SPECULARMAP":"",t.specularColorMap?"#define USE_SPECULAR_COLORMAP":"",t.specularIntensityMap?"#define USE_SPECULAR_INTENSITYMAP":"",t.roughnessMap?"#define USE_ROUGHNESSMAP":"",t.metalnessMap?"#define USE_METALNESSMAP":"",t.alphaMap?"#define USE_ALPHAMAP":"",t.alphaTest?"#define USE_ALPHATEST":"",t.alphaHash?"#define USE_ALPHAHASH":"",t.sheen?"#define USE_SHEEN":"",t.sheenColorMap?"#define USE_SHEEN_COLORMAP":"",t.sheenRoughnessMap?"#define USE_SHEEN_ROUGHNESSMAP":"",t.transmission?"#define USE_TRANSMISSION":"",t.transmissionMap?"#define USE_TRANSMISSIONMAP":"",t.thicknessMap?"#define USE_THICKNESSMAP":"",t.vertexTangents&&t.flatShading===!1?"#define USE_TANGENT":"",t.vertexColors||t.instancingColor?"#define USE_COLOR":"",t.vertexAlphas||t.batchingColor?"#define USE_COLOR_ALPHA":"",t.vertexUv1s?"#define USE_UV1":"",t.vertexUv2s?"#define USE_UV2":"",t.vertexUv3s?"#define USE_UV3":"",t.pointsUvs?"#define USE_POINTS_UV":"",t.gradientMap?"#define USE_GRADIENTMAP":"",t.flatShading?"#define FLAT_SHADED":"",t.doubleSided?"#define DOUBLE_SIDED":"",t.flipSided?"#define FLIP_SIDED":"",t.shadowMapEnabled?"#define USE_SHADOWMAP":"",t.shadowMapEnabled?"#define "+c:"",t.premultipliedAlpha?"#define PREMULTIPLIED_ALPHA":"",t.numLightProbes>0?"#define USE_LIGHT_PROBES":"",t.decodeVideoTexture?"#define DECODE_VIDEO_TEXTURE":"",t.decodeVideoTextureEmissive?"#define DECODE_VIDEO_TEXTURE_EMISSIVE":"",t.logarithmicDepthBuffer?"#define USE_LOGARITHMIC_DEPTH_BUFFER":"",t.reversedDepthBuffer?"#define USE_REVERSED_DEPTH_BUFFER":"","uniform mat4 viewMatrix;","uniform vec3 cameraPosition;","uniform bool isOrthographic;",t.toneMapping!==Rn?"#define TONE_MAPPING":"",t.toneMapping!==Rn?Be.tonemapping_pars_fragment:"",t.toneMapping!==Rn?T_("toneMapping",t.toneMapping):"",t.dithering?"#define DITHERING":"",t.opaque?"#define OPAQUE":"",Be.colorspace_pars_fragment,b_("linearToOutputTexel",t.outputColorSpace),E_(),t.useDepthPacking?"#define DEPTH_PACKING "+t.depthPacking:"",`
`].filter(Fs).join(`
`)),a=nl(a),a=fh(a,t),a=ph(a,t),l=nl(l),l=fh(l,t),l=ph(l,t),a=mh(a),l=mh(l),t.isRawShaderMaterial!==!0&&(x=`#version 300 es
`,g=[d,"#define attribute in","#define varying out","#define texture2D texture"].join(`
`)+`
`+g,m=["#define varying in",t.glslVersion===pc?"":"layout(location = 0) out highp vec4 pc_fragColor;",t.glslVersion===pc?"":"#define gl_FragColor pc_fragColor","#define gl_FragDepthEXT gl_FragDepth","#define texture2D texture","#define textureCube texture","#define texture2DProj textureProj","#define texture2DLodEXT textureLod","#define texture2DProjLodEXT textureProjLod","#define textureCubeLodEXT textureLod","#define texture2DGradEXT textureGrad","#define texture2DProjGradEXT textureProjGrad","#define textureCubeGradEXT textureGrad"].join(`
`)+`
`+m);const M=x+g+a,S=x+m+l,E=hh(i,i.VERTEX_SHADER,M),T=hh(i,i.FRAGMENT_SHADER,S);i.attachShader(_,E),i.attachShader(_,T),t.index0AttributeName!==void 0?i.bindAttribLocation(_,0,t.index0AttributeName):t.morphTargets===!0&&i.bindAttribLocation(_,0,"position"),i.linkProgram(_);function P(C){if(r.debug.checkShaderErrors){const D=i.getProgramInfoLog(_)||"",O=i.getShaderInfoLog(E)||"",B=i.getShaderInfoLog(T)||"",G=D.trim(),k=O.trim(),V=B.trim();let Z=!0,j=!0;if(i.getProgramParameter(_,i.LINK_STATUS)===!1)if(Z=!1,typeof r.debug.onShaderError=="function")r.debug.onShaderError(i,_,E,T);else{const ae=dh(i,E,"vertex"),ce=dh(i,T,"fragment");Pe("THREE.WebGLProgram: Shader Error "+i.getError()+" - VALIDATE_STATUS "+i.getProgramParameter(_,i.VALIDATE_STATUS)+`

Material Name: `+C.name+`
Material Type: `+C.type+`

Program Info Log: `+G+`
`+ae+`
`+ce)}else G!==""?we("WebGLProgram: Program Info Log:",G):(k===""||V==="")&&(j=!1);j&&(C.diagnostics={runnable:Z,programLog:G,vertexShader:{log:k,prefix:g},fragmentShader:{log:V,prefix:m}})}i.deleteShader(E),i.deleteShader(T),v=new Vr(i,_),b=C_(i,_)}let v;this.getUniforms=function(){return v===void 0&&P(this),v};let b;this.getAttributes=function(){return b===void 0&&P(this),b};let U=t.rendererExtensionParallelShaderCompile===!1;return this.isReady=function(){return U===!1&&(U=i.getProgramParameter(_,v_)),U},this.destroy=function(){n.releaseStatesOfProgram(this),i.deleteProgram(_),this.program=void 0},this.type=t.shaderType,this.name=t.shaderName,this.id=y_++,this.cacheKey=e,this.usedTimes=1,this.program=_,this.vertexShader=E,this.fragmentShader=T,this}let X_=0;class q_{constructor(){this.shaderCache=new Map,this.materialCache=new Map}update(e){const t=e.vertexShader,n=e.fragmentShader,i=this._getShaderStage(t),s=this._getShaderStage(n),a=this._getShaderCacheForMaterial(e);return a.has(i)===!1&&(a.add(i),i.usedTimes++),a.has(s)===!1&&(a.add(s),s.usedTimes++),this}remove(e){const t=this.materialCache.get(e);for(const n of t)n.usedTimes--,n.usedTimes===0&&this.shaderCache.delete(n.code);return this.materialCache.delete(e),this}getVertexShaderID(e){return this._getShaderStage(e.vertexShader).id}getFragmentShaderID(e){return this._getShaderStage(e.fragmentShader).id}dispose(){this.shaderCache.clear(),this.materialCache.clear()}_getShaderCacheForMaterial(e){const t=this.materialCache;let n=t.get(e);return n===void 0&&(n=new Set,t.set(e,n)),n}_getShaderStage(e){const t=this.shaderCache;let n=t.get(e);return n===void 0&&(n=new Y_(e),t.set(e,n)),n}}class Y_{constructor(e){this.id=X_++,this.code=e,this.usedTimes=0}}function $_(r,e,t,n,i,s){const a=new yu,l=new q_,c=new Set,u=[],f=new Map,o=n.logarithmicDepthBuffer;let h=n.precision;const d={MeshDepthMaterial:"depth",MeshDistanceMaterial:"distance",MeshNormalMaterial:"normal",MeshBasicMaterial:"basic",MeshLambertMaterial:"lambert",MeshPhongMaterial:"phong",MeshToonMaterial:"toon",MeshStandardMaterial:"physical",MeshPhysicalMaterial:"physical",MeshMatcapMaterial:"matcap",LineBasicMaterial:"basic",LineDashedMaterial:"dashed",PointsMaterial:"points",ShadowMaterial:"shadow",SpriteMaterial:"sprite"};function p(v){return c.add(v),v===0?"uv":`uv${v}`}function _(v,b,U,C,D){const O=C.fog,B=D.geometry,G=v.isMeshStandardMaterial||v.isMeshLambertMaterial||v.isMeshPhongMaterial?C.environment:null,k=v.isMeshStandardMaterial||v.isMeshLambertMaterial&&!v.envMap||v.isMeshPhongMaterial&&!v.envMap,V=e.get(v.envMap||G,k),Z=V&&V.mapping===Jr?V.image.height:null,j=d[v.type];v.precision!==null&&(h=n.getMaxPrecision(v.precision),h!==v.precision&&we("WebGLProgram.getParameters:",v.precision,"not supported, using",h,"instead."));const ae=B.morphAttributes.position||B.morphAttributes.normal||B.morphAttributes.color,ce=ae!==void 0?ae.length:0;let de=0;B.morphAttributes.position!==void 0&&(de=1),B.morphAttributes.normal!==void 0&&(de=2),B.morphAttributes.color!==void 0&&(de=3);let Ne,qe,Ze,$;if(j){const tt=bn[j];Ne=tt.vertexShader,qe=tt.fragmentShader}else Ne=v.vertexShader,qe=v.fragmentShader,l.update(v),Ze=l.getVertexShaderID(v),$=l.getFragmentShaderID(v);const ne=r.getRenderTarget(),re=r.state.buffers.depth.getReversed(),Ue=D.isInstancedMesh===!0,Re=D.isBatchedMesh===!0,Ie=!!v.map,Lt=!!v.matcap,Ye=!!V,et=!!v.aoMap,ct=!!v.lightMap,ke=!!v.bumpMap,Mt=!!v.normalMap,I=!!v.displacementMap,wt=!!v.emissiveMap,Qe=!!v.metalnessMap,dt=!!v.roughnessMap,Me=v.anisotropy>0,A=v.clearcoat>0,y=v.dispersion>0,N=v.iridescence>0,Y=v.sheen>0,K=v.transmission>0,q=Me&&!!v.anisotropyMap,ge=A&&!!v.clearcoatMap,ie=A&&!!v.clearcoatNormalMap,Ae=A&&!!v.clearcoatRoughnessMap,Ce=N&&!!v.iridescenceMap,Q=N&&!!v.iridescenceThicknessMap,ee=Y&&!!v.sheenColorMap,_e=Y&&!!v.sheenRoughnessMap,ve=!!v.specularMap,fe=!!v.specularColorMap,ze=!!v.specularIntensityMap,L=K&&!!v.transmissionMap,se=K&&!!v.thicknessMap,te=!!v.gradientMap,me=!!v.alphaMap,J=v.alphaTest>0,X=!!v.alphaHash,xe=!!v.extensions;let Le=Rn;v.toneMapped&&(ne===null||ne.isXRRenderTarget===!0)&&(Le=r.toneMapping);const ft={shaderID:j,shaderType:v.type,shaderName:v.name,vertexShader:Ne,fragmentShader:qe,defines:v.defines,customVertexShaderID:Ze,customFragmentShaderID:$,isRawShaderMaterial:v.isRawShaderMaterial===!0,glslVersion:v.glslVersion,precision:h,batching:Re,batchingColor:Re&&D._colorsTexture!==null,instancing:Ue,instancingColor:Ue&&D.instanceColor!==null,instancingMorph:Ue&&D.morphTexture!==null,outputColorSpace:ne===null?r.outputColorSpace:ne.isXRRenderTarget===!0?ne.texture.colorSpace:Xt,alphaToCoverage:!!v.alphaToCoverage,map:Ie,matcap:Lt,envMap:Ye,envMapMode:Ye&&V.mapping,envMapCubeUVHeight:Z,aoMap:et,lightMap:ct,bumpMap:ke,normalMap:Mt,displacementMap:I,emissiveMap:wt,normalMapObjectSpace:Mt&&v.normalMapType===Ud,normalMapTangentSpace:Mt&&v.normalMapType===Tl,metalnessMap:Qe,roughnessMap:dt,anisotropy:Me,anisotropyMap:q,clearcoat:A,clearcoatMap:ge,clearcoatNormalMap:ie,clearcoatRoughnessMap:Ae,dispersion:y,iridescence:N,iridescenceMap:Ce,iridescenceThicknessMap:Q,sheen:Y,sheenColorMap:ee,sheenRoughnessMap:_e,specularMap:ve,specularColorMap:fe,specularIntensityMap:ze,transmission:K,transmissionMap:L,thicknessMap:se,gradientMap:te,opaque:v.transparent===!1&&v.blending===ji&&v.alphaToCoverage===!1,alphaMap:me,alphaTest:J,alphaHash:X,combine:v.combine,mapUv:Ie&&p(v.map.channel),aoMapUv:et&&p(v.aoMap.channel),lightMapUv:ct&&p(v.lightMap.channel),bumpMapUv:ke&&p(v.bumpMap.channel),normalMapUv:Mt&&p(v.normalMap.channel),displacementMapUv:I&&p(v.displacementMap.channel),emissiveMapUv:wt&&p(v.emissiveMap.channel),metalnessMapUv:Qe&&p(v.metalnessMap.channel),roughnessMapUv:dt&&p(v.roughnessMap.channel),anisotropyMapUv:q&&p(v.anisotropyMap.channel),clearcoatMapUv:ge&&p(v.clearcoatMap.channel),clearcoatNormalMapUv:ie&&p(v.clearcoatNormalMap.channel),clearcoatRoughnessMapUv:Ae&&p(v.clearcoatRoughnessMap.channel),iridescenceMapUv:Ce&&p(v.iridescenceMap.channel),iridescenceThicknessMapUv:Q&&p(v.iridescenceThicknessMap.channel),sheenColorMapUv:ee&&p(v.sheenColorMap.channel),sheenRoughnessMapUv:_e&&p(v.sheenRoughnessMap.channel),specularMapUv:ve&&p(v.specularMap.channel),specularColorMapUv:fe&&p(v.specularColorMap.channel),specularIntensityMapUv:ze&&p(v.specularIntensityMap.channel),transmissionMapUv:L&&p(v.transmissionMap.channel),thicknessMapUv:se&&p(v.thicknessMap.channel),alphaMapUv:me&&p(v.alphaMap.channel),vertexTangents:!!B.attributes.tangent&&(Mt||Me),vertexColors:v.vertexColors,vertexAlphas:v.vertexColors===!0&&!!B.attributes.color&&B.attributes.color.itemSize===4,pointsUvs:D.isPoints===!0&&!!B.attributes.uv&&(Ie||me),fog:!!O,useFog:v.fog===!0,fogExp2:!!O&&O.isFogExp2,flatShading:v.wireframe===!1&&(v.flatShading===!0||B.attributes.normal===void 0&&Mt===!1&&(v.isMeshLambertMaterial||v.isMeshPhongMaterial||v.isMeshStandardMaterial||v.isMeshPhysicalMaterial)),sizeAttenuation:v.sizeAttenuation===!0,logarithmicDepthBuffer:o,reversedDepthBuffer:re,skinning:D.isSkinnedMesh===!0,morphTargets:B.morphAttributes.position!==void 0,morphNormals:B.morphAttributes.normal!==void 0,morphColors:B.morphAttributes.color!==void 0,morphTargetsCount:ce,morphTextureStride:de,numDirLights:b.directional.length,numPointLights:b.point.length,numSpotLights:b.spot.length,numSpotLightMaps:b.spotLightMap.length,numRectAreaLights:b.rectArea.length,numHemiLights:b.hemi.length,numDirLightShadows:b.directionalShadowMap.length,numPointLightShadows:b.pointShadowMap.length,numSpotLightShadows:b.spotShadowMap.length,numSpotLightShadowsWithMaps:b.numSpotLightShadowsWithMaps,numLightProbes:b.numLightProbes,numClippingPlanes:s.numPlanes,numClipIntersection:s.numIntersection,dithering:v.dithering,shadowMapEnabled:r.shadowMap.enabled&&U.length>0,shadowMapType:r.shadowMap.type,toneMapping:Le,decodeVideoTexture:Ie&&v.map.isVideoTexture===!0&&We.getTransfer(v.map.colorSpace)===Je,decodeVideoTextureEmissive:wt&&v.emissiveMap.isVideoTexture===!0&&We.getTransfer(v.emissiveMap.colorSpace)===Je,premultipliedAlpha:v.premultipliedAlpha,doubleSided:v.side===yt,flipSided:v.side===Wt,useDepthPacking:v.depthPacking>=0,depthPacking:v.depthPacking||0,index0AttributeName:v.index0AttributeName,extensionClipCullDistance:xe&&v.extensions.clipCullDistance===!0&&t.has("WEBGL_clip_cull_distance"),extensionMultiDraw:(xe&&v.extensions.multiDraw===!0||Re)&&t.has("WEBGL_multi_draw"),rendererExtensionParallelShaderCompile:t.has("KHR_parallel_shader_compile"),customProgramCacheKey:v.customProgramCacheKey()};return ft.vertexUv1s=c.has(1),ft.vertexUv2s=c.has(2),ft.vertexUv3s=c.has(3),c.clear(),ft}function g(v){const b=[];if(v.shaderID?b.push(v.shaderID):(b.push(v.customVertexShaderID),b.push(v.customFragmentShaderID)),v.defines!==void 0)for(const U in v.defines)b.push(U),b.push(v.defines[U]);return v.isRawShaderMaterial===!1&&(m(b,v),x(b,v),b.push(r.outputColorSpace)),b.push(v.customProgramCacheKey),b.join()}function m(v,b){v.push(b.precision),v.push(b.outputColorSpace),v.push(b.envMapMode),v.push(b.envMapCubeUVHeight),v.push(b.mapUv),v.push(b.alphaMapUv),v.push(b.lightMapUv),v.push(b.aoMapUv),v.push(b.bumpMapUv),v.push(b.normalMapUv),v.push(b.displacementMapUv),v.push(b.emissiveMapUv),v.push(b.metalnessMapUv),v.push(b.roughnessMapUv),v.push(b.anisotropyMapUv),v.push(b.clearcoatMapUv),v.push(b.clearcoatNormalMapUv),v.push(b.clearcoatRoughnessMapUv),v.push(b.iridescenceMapUv),v.push(b.iridescenceThicknessMapUv),v.push(b.sheenColorMapUv),v.push(b.sheenRoughnessMapUv),v.push(b.specularMapUv),v.push(b.specularColorMapUv),v.push(b.specularIntensityMapUv),v.push(b.transmissionMapUv),v.push(b.thicknessMapUv),v.push(b.combine),v.push(b.fogExp2),v.push(b.sizeAttenuation),v.push(b.morphTargetsCount),v.push(b.morphAttributeCount),v.push(b.numDirLights),v.push(b.numPointLights),v.push(b.numSpotLights),v.push(b.numSpotLightMaps),v.push(b.numHemiLights),v.push(b.numRectAreaLights),v.push(b.numDirLightShadows),v.push(b.numPointLightShadows),v.push(b.numSpotLightShadows),v.push(b.numSpotLightShadowsWithMaps),v.push(b.numLightProbes),v.push(b.shadowMapType),v.push(b.toneMapping),v.push(b.numClippingPlanes),v.push(b.numClipIntersection),v.push(b.depthPacking)}function x(v,b){a.disableAll(),b.instancing&&a.enable(0),b.instancingColor&&a.enable(1),b.instancingMorph&&a.enable(2),b.matcap&&a.enable(3),b.envMap&&a.enable(4),b.normalMapObjectSpace&&a.enable(5),b.normalMapTangentSpace&&a.enable(6),b.clearcoat&&a.enable(7),b.iridescence&&a.enable(8),b.alphaTest&&a.enable(9),b.vertexColors&&a.enable(10),b.vertexAlphas&&a.enable(11),b.vertexUv1s&&a.enable(12),b.vertexUv2s&&a.enable(13),b.vertexUv3s&&a.enable(14),b.vertexTangents&&a.enable(15),b.anisotropy&&a.enable(16),b.alphaHash&&a.enable(17),b.batching&&a.enable(18),b.dispersion&&a.enable(19),b.batchingColor&&a.enable(20),b.gradientMap&&a.enable(21),v.push(a.mask),a.disableAll(),b.fog&&a.enable(0),b.useFog&&a.enable(1),b.flatShading&&a.enable(2),b.logarithmicDepthBuffer&&a.enable(3),b.reversedDepthBuffer&&a.enable(4),b.skinning&&a.enable(5),b.morphTargets&&a.enable(6),b.morphNormals&&a.enable(7),b.morphColors&&a.enable(8),b.premultipliedAlpha&&a.enable(9),b.shadowMapEnabled&&a.enable(10),b.doubleSided&&a.enable(11),b.flipSided&&a.enable(12),b.useDepthPacking&&a.enable(13),b.dithering&&a.enable(14),b.transmission&&a.enable(15),b.sheen&&a.enable(16),b.opaque&&a.enable(17),b.pointsUvs&&a.enable(18),b.decodeVideoTexture&&a.enable(19),b.decodeVideoTextureEmissive&&a.enable(20),b.alphaToCoverage&&a.enable(21),v.push(a.mask)}function M(v){const b=d[v.type];let U;if(b){const C=bn[b];U=Zs.clone(C.uniforms)}else U=v.uniforms;return U}function S(v,b){let U=f.get(b);return U!==void 0?++U.usedTimes:(U=new W_(r,b,v,i),u.push(U),f.set(b,U)),U}function E(v){if(--v.usedTimes===0){const b=u.indexOf(v);u[b]=u[u.length-1],u.pop(),f.delete(v.cacheKey),v.destroy()}}function T(v){l.remove(v)}function P(){l.dispose()}return{getParameters:_,getProgramCacheKey:g,getUniforms:M,acquireProgram:S,releaseProgram:E,releaseShaderCache:T,programs:u,dispose:P}}function K_(){let r=new WeakMap;function e(a){return r.has(a)}function t(a){let l=r.get(a);return l===void 0&&(l={},r.set(a,l)),l}function n(a){r.delete(a)}function i(a,l,c){r.get(a)[l]=c}function s(){r=new WeakMap}return{has:e,get:t,remove:n,update:i,dispose:s}}function j_(r,e){return r.groupOrder!==e.groupOrder?r.groupOrder-e.groupOrder:r.renderOrder!==e.renderOrder?r.renderOrder-e.renderOrder:r.material.id!==e.material.id?r.material.id-e.material.id:r.materialVariant!==e.materialVariant?r.materialVariant-e.materialVariant:r.z!==e.z?r.z-e.z:r.id-e.id}function _h(r,e){return r.groupOrder!==e.groupOrder?r.groupOrder-e.groupOrder:r.renderOrder!==e.renderOrder?r.renderOrder-e.renderOrder:r.z!==e.z?e.z-r.z:r.id-e.id}function xh(){const r=[];let e=0;const t=[],n=[],i=[];function s(){e=0,t.length=0,n.length=0,i.length=0}function a(h){let d=0;return h.isInstancedMesh&&(d+=2),h.isSkinnedMesh&&(d+=1),d}function l(h,d,p,_,g,m){let x=r[e];return x===void 0?(x={id:h.id,object:h,geometry:d,material:p,materialVariant:a(h),groupOrder:_,renderOrder:h.renderOrder,z:g,group:m},r[e]=x):(x.id=h.id,x.object=h,x.geometry=d,x.material=p,x.materialVariant=a(h),x.groupOrder=_,x.renderOrder=h.renderOrder,x.z=g,x.group=m),e++,x}function c(h,d,p,_,g,m){const x=l(h,d,p,_,g,m);p.transmission>0?n.push(x):p.transparent===!0?i.push(x):t.push(x)}function u(h,d,p,_,g,m){const x=l(h,d,p,_,g,m);p.transmission>0?n.unshift(x):p.transparent===!0?i.unshift(x):t.unshift(x)}function f(h,d){t.length>1&&t.sort(h||j_),n.length>1&&n.sort(d||_h),i.length>1&&i.sort(d||_h)}function o(){for(let h=e,d=r.length;h<d;h++){const p=r[h];if(p.id===null)break;p.id=null,p.object=null,p.geometry=null,p.material=null,p.group=null}}return{opaque:t,transmissive:n,transparent:i,init:s,push:c,unshift:u,finish:o,sort:f}}function Z_(){let r=new WeakMap;function e(n,i){const s=r.get(n);let a;return s===void 0?(a=new xh,r.set(n,[a])):i>=s.length?(a=new xh,s.push(a)):a=s[i],a}function t(){r=new WeakMap}return{get:e,dispose:t}}function Q_(){const r={};return{get:function(e){if(r[e.id]!==void 0)return r[e.id];let t;switch(e.type){case"DirectionalLight":t={direction:new R,color:new le};break;case"SpotLight":t={position:new R,direction:new R,color:new le,distance:0,coneCos:0,penumbraCos:0,decay:0};break;case"PointLight":t={position:new R,color:new le,distance:0,decay:0};break;case"HemisphereLight":t={direction:new R,skyColor:new le,groundColor:new le};break;case"RectAreaLight":t={color:new le,position:new R,halfWidth:new R,halfHeight:new R};break}return r[e.id]=t,t}}}function J_(){const r={};return{get:function(e){if(r[e.id]!==void 0)return r[e.id];let t;switch(e.type){case"DirectionalLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ee};break;case"SpotLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ee};break;case"PointLight":t={shadowIntensity:1,shadowBias:0,shadowNormalBias:0,shadowRadius:1,shadowMapSize:new Ee,shadowCameraNear:1,shadowCameraFar:1e3};break}return r[e.id]=t,t}}}let ex=0;function tx(r,e){return(e.castShadow?2:0)-(r.castShadow?2:0)+(e.map?1:0)-(r.map?1:0)}function nx(r){const e=new Q_,t=J_(),n={version:0,hash:{directionalLength:-1,pointLength:-1,spotLength:-1,rectAreaLength:-1,hemiLength:-1,numDirectionalShadows:-1,numPointShadows:-1,numSpotShadows:-1,numSpotMaps:-1,numLightProbes:-1},ambient:[0,0,0],probe:[],directional:[],directionalShadow:[],directionalShadowMap:[],directionalShadowMatrix:[],spot:[],spotLightMap:[],spotShadow:[],spotShadowMap:[],spotLightMatrix:[],rectArea:[],rectAreaLTC1:null,rectAreaLTC2:null,point:[],pointShadow:[],pointShadowMap:[],pointShadowMatrix:[],hemi:[],numSpotLightShadowsWithMaps:0,numLightProbes:0};for(let u=0;u<9;u++)n.probe.push(new R);const i=new R,s=new De,a=new De;function l(u){let f=0,o=0,h=0;for(let b=0;b<9;b++)n.probe[b].set(0,0,0);let d=0,p=0,_=0,g=0,m=0,x=0,M=0,S=0,E=0,T=0,P=0;u.sort(tx);for(let b=0,U=u.length;b<U;b++){const C=u[b],D=C.color,O=C.intensity,B=C.distance;let G=null;if(C.shadow&&C.shadow.map&&(C.shadow.map.texture.format===is?G=C.shadow.map.texture:G=C.shadow.map.depthTexture||C.shadow.map.texture),C.isAmbientLight)f+=D.r*O,o+=D.g*O,h+=D.b*O;else if(C.isLightProbe){for(let k=0;k<9;k++)n.probe[k].addScaledVector(C.sh.coefficients[k],O);P++}else if(C.isDirectionalLight){const k=e.get(C);if(k.color.copy(C.color).multiplyScalar(C.intensity),C.castShadow){const V=C.shadow,Z=t.get(C);Z.shadowIntensity=V.intensity,Z.shadowBias=V.bias,Z.shadowNormalBias=V.normalBias,Z.shadowRadius=V.radius,Z.shadowMapSize=V.mapSize,n.directionalShadow[d]=Z,n.directionalShadowMap[d]=G,n.directionalShadowMatrix[d]=C.shadow.matrix,x++}n.directional[d]=k,d++}else if(C.isSpotLight){const k=e.get(C);k.position.setFromMatrixPosition(C.matrixWorld),k.color.copy(D).multiplyScalar(O),k.distance=B,k.coneCos=Math.cos(C.angle),k.penumbraCos=Math.cos(C.angle*(1-C.penumbra)),k.decay=C.decay,n.spot[_]=k;const V=C.shadow;if(C.map&&(n.spotLightMap[E]=C.map,E++,V.updateMatrices(C),C.castShadow&&T++),n.spotLightMatrix[_]=V.matrix,C.castShadow){const Z=t.get(C);Z.shadowIntensity=V.intensity,Z.shadowBias=V.bias,Z.shadowNormalBias=V.normalBias,Z.shadowRadius=V.radius,Z.shadowMapSize=V.mapSize,n.spotShadow[_]=Z,n.spotShadowMap[_]=G,S++}_++}else if(C.isRectAreaLight){const k=e.get(C);k.color.copy(D).multiplyScalar(O),k.halfWidth.set(C.width*.5,0,0),k.halfHeight.set(0,C.height*.5,0),n.rectArea[g]=k,g++}else if(C.isPointLight){const k=e.get(C);if(k.color.copy(C.color).multiplyScalar(C.intensity),k.distance=C.distance,k.decay=C.decay,C.castShadow){const V=C.shadow,Z=t.get(C);Z.shadowIntensity=V.intensity,Z.shadowBias=V.bias,Z.shadowNormalBias=V.normalBias,Z.shadowRadius=V.radius,Z.shadowMapSize=V.mapSize,Z.shadowCameraNear=V.camera.near,Z.shadowCameraFar=V.camera.far,n.pointShadow[p]=Z,n.pointShadowMap[p]=G,n.pointShadowMatrix[p]=C.shadow.matrix,M++}n.point[p]=k,p++}else if(C.isHemisphereLight){const k=e.get(C);k.skyColor.copy(C.color).multiplyScalar(O),k.groundColor.copy(C.groundColor).multiplyScalar(O),n.hemi[m]=k,m++}}g>0&&(r.has("OES_texture_float_linear")===!0?(n.rectAreaLTC1=oe.LTC_FLOAT_1,n.rectAreaLTC2=oe.LTC_FLOAT_2):(n.rectAreaLTC1=oe.LTC_HALF_1,n.rectAreaLTC2=oe.LTC_HALF_2)),n.ambient[0]=f,n.ambient[1]=o,n.ambient[2]=h;const v=n.hash;(v.directionalLength!==d||v.pointLength!==p||v.spotLength!==_||v.rectAreaLength!==g||v.hemiLength!==m||v.numDirectionalShadows!==x||v.numPointShadows!==M||v.numSpotShadows!==S||v.numSpotMaps!==E||v.numLightProbes!==P)&&(n.directional.length=d,n.spot.length=_,n.rectArea.length=g,n.point.length=p,n.hemi.length=m,n.directionalShadow.length=x,n.directionalShadowMap.length=x,n.pointShadow.length=M,n.pointShadowMap.length=M,n.spotShadow.length=S,n.spotShadowMap.length=S,n.directionalShadowMatrix.length=x,n.pointShadowMatrix.length=M,n.spotLightMatrix.length=S+E-T,n.spotLightMap.length=E,n.numSpotLightShadowsWithMaps=T,n.numLightProbes=P,v.directionalLength=d,v.pointLength=p,v.spotLength=_,v.rectAreaLength=g,v.hemiLength=m,v.numDirectionalShadows=x,v.numPointShadows=M,v.numSpotShadows=S,v.numSpotMaps=E,v.numLightProbes=P,n.version=ex++)}function c(u,f){let o=0,h=0,d=0,p=0,_=0;const g=f.matrixWorldInverse;for(let m=0,x=u.length;m<x;m++){const M=u[m];if(M.isDirectionalLight){const S=n.directional[o];S.direction.setFromMatrixPosition(M.matrixWorld),i.setFromMatrixPosition(M.target.matrixWorld),S.direction.sub(i),S.direction.transformDirection(g),o++}else if(M.isSpotLight){const S=n.spot[d];S.position.setFromMatrixPosition(M.matrixWorld),S.position.applyMatrix4(g),S.direction.setFromMatrixPosition(M.matrixWorld),i.setFromMatrixPosition(M.target.matrixWorld),S.direction.sub(i),S.direction.transformDirection(g),d++}else if(M.isRectAreaLight){const S=n.rectArea[p];S.position.setFromMatrixPosition(M.matrixWorld),S.position.applyMatrix4(g),a.identity(),s.copy(M.matrixWorld),s.premultiply(g),a.extractRotation(s),S.halfWidth.set(M.width*.5,0,0),S.halfHeight.set(0,M.height*.5,0),S.halfWidth.applyMatrix4(a),S.halfHeight.applyMatrix4(a),p++}else if(M.isPointLight){const S=n.point[h];S.position.setFromMatrixPosition(M.matrixWorld),S.position.applyMatrix4(g),h++}else if(M.isHemisphereLight){const S=n.hemi[_];S.direction.setFromMatrixPosition(M.matrixWorld),S.direction.transformDirection(g),_++}}}return{setup:l,setupView:c,state:n}}function vh(r){const e=new nx(r),t=[],n=[];function i(f){u.camera=f,t.length=0,n.length=0}function s(f){t.push(f)}function a(f){n.push(f)}function l(){e.setup(t)}function c(f){e.setupView(t,f)}const u={lightsArray:t,shadowsArray:n,camera:null,lights:e,transmissionRenderTarget:{}};return{init:i,state:u,setupLights:l,setupLightsView:c,pushLight:s,pushShadow:a}}function ix(r){let e=new WeakMap;function t(i,s=0){const a=e.get(i);let l;return a===void 0?(l=new vh(r),e.set(i,[l])):s>=a.length?(l=new vh(r),a.push(l)):l=a[s],l}function n(){e=new WeakMap}return{get:t,dispose:n}}const sx=`void main() {
	gl_Position = vec4( position, 1.0 );
}`,rx=`uniform sampler2D shadow_pass;
uniform vec2 resolution;
uniform float radius;
void main() {
	const float samples = float( VSM_SAMPLES );
	float mean = 0.0;
	float squared_mean = 0.0;
	float uvStride = samples <= 1.0 ? 0.0 : 2.0 / ( samples - 1.0 );
	float uvStart = samples <= 1.0 ? 0.0 : - 1.0;
	for ( float i = 0.0; i < samples; i ++ ) {
		float uvOffset = uvStart + i * uvStride;
		#ifdef HORIZONTAL_PASS
			vec2 distribution = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( uvOffset, 0.0 ) * radius ) / resolution ).rg;
			mean += distribution.x;
			squared_mean += distribution.y * distribution.y + distribution.x * distribution.x;
		#else
			float depth = texture2D( shadow_pass, ( gl_FragCoord.xy + vec2( 0.0, uvOffset ) * radius ) / resolution ).r;
			mean += depth;
			squared_mean += depth * depth;
		#endif
	}
	mean = mean / samples;
	squared_mean = squared_mean / samples;
	float std_dev = sqrt( max( 0.0, squared_mean - mean * mean ) );
	gl_FragColor = vec4( mean, std_dev, 0.0, 1.0 );
}`,ax=[new R(1,0,0),new R(-1,0,0),new R(0,1,0),new R(0,-1,0),new R(0,0,1),new R(0,0,-1)],ox=[new R(0,-1,0),new R(0,-1,0),new R(0,0,1),new R(0,0,-1),new R(0,-1,0),new R(0,-1,0)],yh=new De,As=new R,Ha=new R;function lx(r,e,t){let n=new Dl;const i=new Ee,s=new Ee,a=new gt,l=new Kf,c=new jf,u={},f=t.maxTextureSize,o={[on]:Wt,[Wt]:on,[yt]:yt},h=new Rt({defines:{VSM_SAMPLES:8},uniforms:{shadow_pass:{value:null},resolution:{value:new Ee},radius:{value:4}},vertexShader:sx,fragmentShader:rx}),d=h.clone();d.defines.HORIZONTAL_PASS=1;const p=new xt;p.setAttribute("position",new mt(new Float32Array([-1,-1,.5,3,-1,.5,-1,3,.5]),3));const _=new lt(p,h),g=this;this.enabled=!1,this.autoUpdate=!0,this.needsUpdate=!1,this.type=Os;let m=this.type;this.render=function(T,P,v){if(g.enabled===!1||g.autoUpdate===!1&&g.needsUpdate===!1||T.length===0)return;this.type===ud&&(we("WebGLShadowMap: PCFSoftShadowMap has been deprecated. Using PCFShadowMap instead."),this.type=Os);const b=r.getRenderTarget(),U=r.getActiveCubeFace(),C=r.getActiveMipmapLevel(),D=r.state;D.setBlending(An),D.buffers.depth.getReversed()===!0?D.buffers.color.setClear(0,0,0,0):D.buffers.color.setClear(1,1,1,1),D.buffers.depth.setTest(!0),D.setScissorTest(!1);const O=m!==this.type;O&&P.traverse(function(B){B.material&&(Array.isArray(B.material)?B.material.forEach(G=>G.needsUpdate=!0):B.material.needsUpdate=!0)});for(let B=0,G=T.length;B<G;B++){const k=T[B],V=k.shadow;if(V===void 0){we("WebGLShadowMap:",k,"has no shadow.");continue}if(V.autoUpdate===!1&&V.needsUpdate===!1)continue;i.copy(V.mapSize);const Z=V.getFrameExtents();i.multiply(Z),s.copy(V.mapSize),(i.x>f||i.y>f)&&(i.x>f&&(s.x=Math.floor(f/Z.x),i.x=s.x*Z.x,V.mapSize.x=s.x),i.y>f&&(s.y=Math.floor(f/Z.y),i.y=s.y*Z.y,V.mapSize.y=s.y));const j=r.state.buffers.depth.getReversed();if(V.camera._reversedDepth=j,V.map===null||O===!0){if(V.map!==null&&(V.map.depthTexture!==null&&(V.map.depthTexture.dispose(),V.map.depthTexture=null),V.map.dispose()),this.type===Ds){if(k.isPointLight){we("WebGLShadowMap: VSM shadow maps are not supported for PointLights. Use PCF or BasicShadowMap instead.");continue}V.map=new Kt(i.x,i.y,{format:is,type:$t,minFilter:_t,magFilter:_t,generateMipmaps:!1}),V.map.texture.name=k.name+".shadowMap",V.map.depthTexture=new Ks(i.x,i.y,an),V.map.depthTexture.name=k.name+".shadowMapDepth",V.map.depthTexture.format=Xn,V.map.depthTexture.compareFunction=null,V.map.depthTexture.minFilter=At,V.map.depthTexture.magFilter=At}else k.isPointLight?(V.map=new Bu(i.x),V.map.depthTexture=new Xf(i.x,Pn)):(V.map=new Kt(i.x,i.y),V.map.depthTexture=new Ks(i.x,i.y,Pn)),V.map.depthTexture.name=k.name+".shadowMap",V.map.depthTexture.format=Xn,this.type===Os?(V.map.depthTexture.compareFunction=j?Al:El,V.map.depthTexture.minFilter=_t,V.map.depthTexture.magFilter=_t):(V.map.depthTexture.compareFunction=null,V.map.depthTexture.minFilter=At,V.map.depthTexture.magFilter=At);V.camera.updateProjectionMatrix()}const ae=V.map.isWebGLCubeRenderTarget?6:1;for(let ce=0;ce<ae;ce++){if(V.map.isWebGLCubeRenderTarget)r.setRenderTarget(V.map,ce),r.clear();else{ce===0&&(r.setRenderTarget(V.map),r.clear());const de=V.getViewport(ce);a.set(s.x*de.x,s.y*de.y,s.x*de.z,s.y*de.w),D.viewport(a)}if(k.isPointLight){const de=V.camera,Ne=V.matrix,qe=k.distance||de.far;qe!==de.far&&(de.far=qe,de.updateProjectionMatrix()),As.setFromMatrixPosition(k.matrixWorld),de.position.copy(As),Ha.copy(de.position),Ha.add(ax[ce]),de.up.copy(ox[ce]),de.lookAt(Ha),de.updateMatrixWorld(),Ne.makeTranslation(-As.x,-As.y,-As.z),yh.multiplyMatrices(de.projectionMatrix,de.matrixWorldInverse),V._frustum.setFromProjectionMatrix(yh,de.coordinateSystem,de.reversedDepth)}else V.updateMatrices(k);n=V.getFrustum(),S(P,v,V.camera,k,this.type)}V.isPointLightShadow!==!0&&this.type===Ds&&x(V,v),V.needsUpdate=!1}m=this.type,g.needsUpdate=!1,r.setRenderTarget(b,U,C)};function x(T,P){const v=e.update(_);h.defines.VSM_SAMPLES!==T.blurSamples&&(h.defines.VSM_SAMPLES=T.blurSamples,d.defines.VSM_SAMPLES=T.blurSamples,h.needsUpdate=!0,d.needsUpdate=!0),T.mapPass===null&&(T.mapPass=new Kt(i.x,i.y,{format:is,type:$t})),h.uniforms.shadow_pass.value=T.map.depthTexture,h.uniforms.resolution.value=T.mapSize,h.uniforms.radius.value=T.radius,r.setRenderTarget(T.mapPass),r.clear(),r.renderBufferDirect(P,null,v,h,_,null),d.uniforms.shadow_pass.value=T.mapPass.texture,d.uniforms.resolution.value=T.mapSize,d.uniforms.radius.value=T.radius,r.setRenderTarget(T.map),r.clear(),r.renderBufferDirect(P,null,v,d,_,null)}function M(T,P,v,b){let U=null;const C=v.isPointLight===!0?T.customDistanceMaterial:T.customDepthMaterial;if(C!==void 0)U=C;else if(U=v.isPointLight===!0?c:l,r.localClippingEnabled&&P.clipShadows===!0&&Array.isArray(P.clippingPlanes)&&P.clippingPlanes.length!==0||P.displacementMap&&P.displacementScale!==0||P.alphaMap&&P.alphaTest>0||P.map&&P.alphaTest>0||P.alphaToCoverage===!0){const D=U.uuid,O=P.uuid;let B=u[D];B===void 0&&(B={},u[D]=B);let G=B[O];G===void 0&&(G=U.clone(),B[O]=G,P.addEventListener("dispose",E)),U=G}if(U.visible=P.visible,U.wireframe=P.wireframe,b===Ds?U.side=P.shadowSide!==null?P.shadowSide:P.side:U.side=P.shadowSide!==null?P.shadowSide:o[P.side],U.alphaMap=P.alphaMap,U.alphaTest=P.alphaToCoverage===!0?.5:P.alphaTest,U.map=P.map,U.clipShadows=P.clipShadows,U.clippingPlanes=P.clippingPlanes,U.clipIntersection=P.clipIntersection,U.displacementMap=P.displacementMap,U.displacementScale=P.displacementScale,U.displacementBias=P.displacementBias,U.wireframeLinewidth=P.wireframeLinewidth,U.linewidth=P.linewidth,v.isPointLight===!0&&U.isMeshDistanceMaterial===!0){const D=r.properties.get(U);D.light=v}return U}function S(T,P,v,b,U){if(T.visible===!1)return;if(T.layers.test(P.layers)&&(T.isMesh||T.isLine||T.isPoints)&&(T.castShadow||T.receiveShadow&&U===Ds)&&(!T.frustumCulled||n.intersectsObject(T))){T.modelViewMatrix.multiplyMatrices(v.matrixWorldInverse,T.matrixWorld);const O=e.update(T),B=T.material;if(Array.isArray(B)){const G=O.groups;for(let k=0,V=G.length;k<V;k++){const Z=G[k],j=B[Z.materialIndex];if(j&&j.visible){const ae=M(T,j,b,U);T.onBeforeShadow(r,T,P,v,O,ae,Z),r.renderBufferDirect(v,null,O,ae,T,Z),T.onAfterShadow(r,T,P,v,O,ae,Z)}}}else if(B.visible){const G=M(T,B,b,U);T.onBeforeShadow(r,T,P,v,O,G,null),r.renderBufferDirect(v,null,O,G,T,null),T.onAfterShadow(r,T,P,v,O,G,null)}}const D=T.children;for(let O=0,B=D.length;O<B;O++)S(D[O],P,v,b,U)}function E(T){T.target.removeEventListener("dispose",E);for(const v in u){const b=u[v],U=T.target.uuid;U in b&&(b[U].dispose(),delete b[U])}}}function cx(r,e){function t(){let L=!1;const se=new gt;let te=null;const me=new gt(0,0,0,0);return{setMask:function(J){te!==J&&!L&&(r.colorMask(J,J,J,J),te=J)},setLocked:function(J){L=J},setClear:function(J,X,xe,Le,ft){ft===!0&&(J*=Le,X*=Le,xe*=Le),se.set(J,X,xe,Le),me.equals(se)===!1&&(r.clearColor(J,X,xe,Le),me.copy(se))},reset:function(){L=!1,te=null,me.set(-1,0,0,0)}}}function n(){let L=!1,se=!1,te=null,me=null,J=null;return{setReversed:function(X){if(se!==X){const xe=e.get("EXT_clip_control");X?xe.clipControlEXT(xe.LOWER_LEFT_EXT,xe.ZERO_TO_ONE_EXT):xe.clipControlEXT(xe.LOWER_LEFT_EXT,xe.NEGATIVE_ONE_TO_ONE_EXT),se=X;const Le=J;J=null,this.setClear(Le)}},getReversed:function(){return se},setTest:function(X){X?ne(r.DEPTH_TEST):re(r.DEPTH_TEST)},setMask:function(X){te!==X&&!L&&(r.depthMask(X),te=X)},setFunc:function(X){if(se&&(X=Yd[X]),me!==X){switch(X){case uo:r.depthFunc(r.NEVER);break;case fo:r.depthFunc(r.ALWAYS);break;case po:r.depthFunc(r.LESS);break;case es:r.depthFunc(r.LEQUAL);break;case mo:r.depthFunc(r.EQUAL);break;case go:r.depthFunc(r.GEQUAL);break;case _o:r.depthFunc(r.GREATER);break;case xo:r.depthFunc(r.NOTEQUAL);break;default:r.depthFunc(r.LEQUAL)}me=X}},setLocked:function(X){L=X},setClear:function(X){J!==X&&(J=X,se&&(X=1-X),r.clearDepth(X))},reset:function(){L=!1,te=null,me=null,J=null,se=!1}}}function i(){let L=!1,se=null,te=null,me=null,J=null,X=null,xe=null,Le=null,ft=null;return{setTest:function(tt){L||(tt?ne(r.STENCIL_TEST):re(r.STENCIL_TEST))},setMask:function(tt){se!==tt&&!L&&(r.stencilMask(tt),se=tt)},setFunc:function(tt,Dn,Nn){(te!==tt||me!==Dn||J!==Nn)&&(r.stencilFunc(tt,Dn,Nn),te=tt,me=Dn,J=Nn)},setOp:function(tt,Dn,Nn){(X!==tt||xe!==Dn||Le!==Nn)&&(r.stencilOp(tt,Dn,Nn),X=tt,xe=Dn,Le=Nn)},setLocked:function(tt){L=tt},setClear:function(tt){ft!==tt&&(r.clearStencil(tt),ft=tt)},reset:function(){L=!1,se=null,te=null,me=null,J=null,X=null,xe=null,Le=null,ft=null}}}const s=new t,a=new n,l=new i,c=new WeakMap,u=new WeakMap;let f={},o={},h=new WeakMap,d=[],p=null,_=!1,g=null,m=null,x=null,M=null,S=null,E=null,T=null,P=new le(0,0,0),v=0,b=!1,U=null,C=null,D=null,O=null,B=null;const G=r.getParameter(r.MAX_COMBINED_TEXTURE_IMAGE_UNITS);let k=!1,V=0;const Z=r.getParameter(r.VERSION);Z.indexOf("WebGL")!==-1?(V=parseFloat(/^WebGL (\d)/.exec(Z)[1]),k=V>=1):Z.indexOf("OpenGL ES")!==-1&&(V=parseFloat(/^OpenGL ES (\d)/.exec(Z)[1]),k=V>=2);let j=null,ae={};const ce=r.getParameter(r.SCISSOR_BOX),de=r.getParameter(r.VIEWPORT),Ne=new gt().fromArray(ce),qe=new gt().fromArray(de);function Ze(L,se,te,me){const J=new Uint8Array(4),X=r.createTexture();r.bindTexture(L,X),r.texParameteri(L,r.TEXTURE_MIN_FILTER,r.NEAREST),r.texParameteri(L,r.TEXTURE_MAG_FILTER,r.NEAREST);for(let xe=0;xe<te;xe++)L===r.TEXTURE_3D||L===r.TEXTURE_2D_ARRAY?r.texImage3D(se,0,r.RGBA,1,1,me,0,r.RGBA,r.UNSIGNED_BYTE,J):r.texImage2D(se+xe,0,r.RGBA,1,1,0,r.RGBA,r.UNSIGNED_BYTE,J);return X}const $={};$[r.TEXTURE_2D]=Ze(r.TEXTURE_2D,r.TEXTURE_2D,1),$[r.TEXTURE_CUBE_MAP]=Ze(r.TEXTURE_CUBE_MAP,r.TEXTURE_CUBE_MAP_POSITIVE_X,6),$[r.TEXTURE_2D_ARRAY]=Ze(r.TEXTURE_2D_ARRAY,r.TEXTURE_2D_ARRAY,1,1),$[r.TEXTURE_3D]=Ze(r.TEXTURE_3D,r.TEXTURE_3D,1,1),s.setClear(0,0,0,1),a.setClear(1),l.setClear(0),ne(r.DEPTH_TEST),a.setFunc(es),ke(!1),Mt(rc),ne(r.CULL_FACE),et(An);function ne(L){f[L]!==!0&&(r.enable(L),f[L]=!0)}function re(L){f[L]!==!1&&(r.disable(L),f[L]=!1)}function Ue(L,se){return o[L]!==se?(r.bindFramebuffer(L,se),o[L]=se,L===r.DRAW_FRAMEBUFFER&&(o[r.FRAMEBUFFER]=se),L===r.FRAMEBUFFER&&(o[r.DRAW_FRAMEBUFFER]=se),!0):!1}function Re(L,se){let te=d,me=!1;if(L){te=h.get(se),te===void 0&&(te=[],h.set(se,te));const J=L.textures;if(te.length!==J.length||te[0]!==r.COLOR_ATTACHMENT0){for(let X=0,xe=J.length;X<xe;X++)te[X]=r.COLOR_ATTACHMENT0+X;te.length=J.length,me=!0}}else te[0]!==r.BACK&&(te[0]=r.BACK,me=!0);me&&r.drawBuffers(te)}function Ie(L){return p!==L?(r.useProgram(L),p=L,!0):!1}const Lt={[yi]:r.FUNC_ADD,[fd]:r.FUNC_SUBTRACT,[pd]:r.FUNC_REVERSE_SUBTRACT};Lt[md]=r.MIN,Lt[gd]=r.MAX;const Ye={[_d]:r.ZERO,[xd]:r.ONE,[vd]:r.SRC_COLOR,[co]:r.SRC_ALPHA,[Td]:r.SRC_ALPHA_SATURATE,[bd]:r.DST_COLOR,[Md]:r.DST_ALPHA,[yd]:r.ONE_MINUS_SRC_COLOR,[ho]:r.ONE_MINUS_SRC_ALPHA,[wd]:r.ONE_MINUS_DST_COLOR,[Sd]:r.ONE_MINUS_DST_ALPHA,[Ed]:r.CONSTANT_COLOR,[Ad]:r.ONE_MINUS_CONSTANT_COLOR,[Rd]:r.CONSTANT_ALPHA,[Cd]:r.ONE_MINUS_CONSTANT_ALPHA};function et(L,se,te,me,J,X,xe,Le,ft,tt){if(L===An){_===!0&&(re(r.BLEND),_=!1);return}if(_===!1&&(ne(r.BLEND),_=!0),L!==dd){if(L!==g||tt!==b){if((m!==yi||S!==yi)&&(r.blendEquation(r.FUNC_ADD),m=yi,S=yi),tt)switch(L){case ji:r.blendFuncSeparate(r.ONE,r.ONE_MINUS_SRC_ALPHA,r.ONE,r.ONE_MINUS_SRC_ALPHA);break;case Gs:r.blendFunc(r.ONE,r.ONE);break;case ac:r.blendFuncSeparate(r.ZERO,r.ONE_MINUS_SRC_COLOR,r.ZERO,r.ONE);break;case oc:r.blendFuncSeparate(r.DST_COLOR,r.ONE_MINUS_SRC_ALPHA,r.ZERO,r.ONE);break;default:Pe("WebGLState: Invalid blending: ",L);break}else switch(L){case ji:r.blendFuncSeparate(r.SRC_ALPHA,r.ONE_MINUS_SRC_ALPHA,r.ONE,r.ONE_MINUS_SRC_ALPHA);break;case Gs:r.blendFuncSeparate(r.SRC_ALPHA,r.ONE,r.ONE,r.ONE);break;case ac:Pe("WebGLState: SubtractiveBlending requires material.premultipliedAlpha = true");break;case oc:Pe("WebGLState: MultiplyBlending requires material.premultipliedAlpha = true");break;default:Pe("WebGLState: Invalid blending: ",L);break}x=null,M=null,E=null,T=null,P.set(0,0,0),v=0,g=L,b=tt}return}J=J||se,X=X||te,xe=xe||me,(se!==m||J!==S)&&(r.blendEquationSeparate(Lt[se],Lt[J]),m=se,S=J),(te!==x||me!==M||X!==E||xe!==T)&&(r.blendFuncSeparate(Ye[te],Ye[me],Ye[X],Ye[xe]),x=te,M=me,E=X,T=xe),(Le.equals(P)===!1||ft!==v)&&(r.blendColor(Le.r,Le.g,Le.b,ft),P.copy(Le),v=ft),g=L,b=!1}function ct(L,se){L.side===yt?re(r.CULL_FACE):ne(r.CULL_FACE);let te=L.side===Wt;se&&(te=!te),ke(te),L.blending===ji&&L.transparent===!1?et(An):et(L.blending,L.blendEquation,L.blendSrc,L.blendDst,L.blendEquationAlpha,L.blendSrcAlpha,L.blendDstAlpha,L.blendColor,L.blendAlpha,L.premultipliedAlpha),a.setFunc(L.depthFunc),a.setTest(L.depthTest),a.setMask(L.depthWrite),s.setMask(L.colorWrite);const me=L.stencilWrite;l.setTest(me),me&&(l.setMask(L.stencilWriteMask),l.setFunc(L.stencilFunc,L.stencilRef,L.stencilFuncMask),l.setOp(L.stencilFail,L.stencilZFail,L.stencilZPass)),wt(L.polygonOffset,L.polygonOffsetFactor,L.polygonOffsetUnits),L.alphaToCoverage===!0?ne(r.SAMPLE_ALPHA_TO_COVERAGE):re(r.SAMPLE_ALPHA_TO_COVERAGE)}function ke(L){U!==L&&(L?r.frontFace(r.CW):r.frontFace(r.CCW),U=L)}function Mt(L){L!==cd?(ne(r.CULL_FACE),L!==C&&(L===rc?r.cullFace(r.BACK):L===hd?r.cullFace(r.FRONT):r.cullFace(r.FRONT_AND_BACK))):re(r.CULL_FACE),C=L}function I(L){L!==D&&(k&&r.lineWidth(L),D=L)}function wt(L,se,te){L?(ne(r.POLYGON_OFFSET_FILL),(O!==se||B!==te)&&(O=se,B=te,a.getReversed()&&(se=-se),r.polygonOffset(se,te))):re(r.POLYGON_OFFSET_FILL)}function Qe(L){L?ne(r.SCISSOR_TEST):re(r.SCISSOR_TEST)}function dt(L){L===void 0&&(L=r.TEXTURE0+G-1),j!==L&&(r.activeTexture(L),j=L)}function Me(L,se,te){te===void 0&&(j===null?te=r.TEXTURE0+G-1:te=j);let me=ae[te];me===void 0&&(me={type:void 0,texture:void 0},ae[te]=me),(me.type!==L||me.texture!==se)&&(j!==te&&(r.activeTexture(te),j=te),r.bindTexture(L,se||$[L]),me.type=L,me.texture=se)}function A(){const L=ae[j];L!==void 0&&L.type!==void 0&&(r.bindTexture(L.type,null),L.type=void 0,L.texture=void 0)}function y(){try{r.compressedTexImage2D(...arguments)}catch(L){Pe("WebGLState:",L)}}function N(){try{r.compressedTexImage3D(...arguments)}catch(L){Pe("WebGLState:",L)}}function Y(){try{r.texSubImage2D(...arguments)}catch(L){Pe("WebGLState:",L)}}function K(){try{r.texSubImage3D(...arguments)}catch(L){Pe("WebGLState:",L)}}function q(){try{r.compressedTexSubImage2D(...arguments)}catch(L){Pe("WebGLState:",L)}}function ge(){try{r.compressedTexSubImage3D(...arguments)}catch(L){Pe("WebGLState:",L)}}function ie(){try{r.texStorage2D(...arguments)}catch(L){Pe("WebGLState:",L)}}function Ae(){try{r.texStorage3D(...arguments)}catch(L){Pe("WebGLState:",L)}}function Ce(){try{r.texImage2D(...arguments)}catch(L){Pe("WebGLState:",L)}}function Q(){try{r.texImage3D(...arguments)}catch(L){Pe("WebGLState:",L)}}function ee(L){Ne.equals(L)===!1&&(r.scissor(L.x,L.y,L.z,L.w),Ne.copy(L))}function _e(L){qe.equals(L)===!1&&(r.viewport(L.x,L.y,L.z,L.w),qe.copy(L))}function ve(L,se){let te=u.get(se);te===void 0&&(te=new WeakMap,u.set(se,te));let me=te.get(L);me===void 0&&(me=r.getUniformBlockIndex(se,L.name),te.set(L,me))}function fe(L,se){const me=u.get(se).get(L);c.get(se)!==me&&(r.uniformBlockBinding(se,me,L.__bindingPointIndex),c.set(se,me))}function ze(){r.disable(r.BLEND),r.disable(r.CULL_FACE),r.disable(r.DEPTH_TEST),r.disable(r.POLYGON_OFFSET_FILL),r.disable(r.SCISSOR_TEST),r.disable(r.STENCIL_TEST),r.disable(r.SAMPLE_ALPHA_TO_COVERAGE),r.blendEquation(r.FUNC_ADD),r.blendFunc(r.ONE,r.ZERO),r.blendFuncSeparate(r.ONE,r.ZERO,r.ONE,r.ZERO),r.blendColor(0,0,0,0),r.colorMask(!0,!0,!0,!0),r.clearColor(0,0,0,0),r.depthMask(!0),r.depthFunc(r.LESS),a.setReversed(!1),r.clearDepth(1),r.stencilMask(4294967295),r.stencilFunc(r.ALWAYS,0,4294967295),r.stencilOp(r.KEEP,r.KEEP,r.KEEP),r.clearStencil(0),r.cullFace(r.BACK),r.frontFace(r.CCW),r.polygonOffset(0,0),r.activeTexture(r.TEXTURE0),r.bindFramebuffer(r.FRAMEBUFFER,null),r.bindFramebuffer(r.DRAW_FRAMEBUFFER,null),r.bindFramebuffer(r.READ_FRAMEBUFFER,null),r.useProgram(null),r.lineWidth(1),r.scissor(0,0,r.canvas.width,r.canvas.height),r.viewport(0,0,r.canvas.width,r.canvas.height),f={},j=null,ae={},o={},h=new WeakMap,d=[],p=null,_=!1,g=null,m=null,x=null,M=null,S=null,E=null,T=null,P=new le(0,0,0),v=0,b=!1,U=null,C=null,D=null,O=null,B=null,Ne.set(0,0,r.canvas.width,r.canvas.height),qe.set(0,0,r.canvas.width,r.canvas.height),s.reset(),a.reset(),l.reset()}return{buffers:{color:s,depth:a,stencil:l},enable:ne,disable:re,bindFramebuffer:Ue,drawBuffers:Re,useProgram:Ie,setBlending:et,setMaterial:ct,setFlipSided:ke,setCullFace:Mt,setLineWidth:I,setPolygonOffset:wt,setScissorTest:Qe,activeTexture:dt,bindTexture:Me,unbindTexture:A,compressedTexImage2D:y,compressedTexImage3D:N,texImage2D:Ce,texImage3D:Q,updateUBOMapping:ve,uniformBlockBinding:fe,texStorage2D:ie,texStorage3D:Ae,texSubImage2D:Y,texSubImage3D:K,compressedTexSubImage2D:q,compressedTexSubImage3D:ge,scissor:ee,viewport:_e,reset:ze}}function hx(r,e,t,n,i,s,a){const l=e.has("WEBGL_multisampled_render_to_texture")?e.get("WEBGL_multisampled_render_to_texture"):null,c=typeof navigator>"u"?!1:/OculusBrowser/g.test(navigator.userAgent),u=new Ee,f=new WeakMap;let o;const h=new WeakMap;let d=!1;try{d=typeof OffscreenCanvas<"u"&&new OffscreenCanvas(1,1).getContext("2d")!==null}catch{}function p(A,y){return d?new OffscreenCanvas(A,y):Ys("canvas")}function _(A,y,N){let Y=1;const K=Me(A);if((K.width>N||K.height>N)&&(Y=N/Math.max(K.width,K.height)),Y<1)if(typeof HTMLImageElement<"u"&&A instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&A instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&A instanceof ImageBitmap||typeof VideoFrame<"u"&&A instanceof VideoFrame){const q=Math.floor(Y*K.width),ge=Math.floor(Y*K.height);o===void 0&&(o=p(q,ge));const ie=y?p(q,ge):o;return ie.width=q,ie.height=ge,ie.getContext("2d").drawImage(A,0,0,q,ge),we("WebGLRenderer: Texture has been resized from ("+K.width+"x"+K.height+") to ("+q+"x"+ge+")."),ie}else return"data"in A&&we("WebGLRenderer: Image in DataTexture is too big ("+K.width+"x"+K.height+")."),A;return A}function g(A){return A.generateMipmaps}function m(A){r.generateMipmap(A)}function x(A){return A.isWebGLCubeRenderTarget?r.TEXTURE_CUBE_MAP:A.isWebGL3DRenderTarget?r.TEXTURE_3D:A.isWebGLArrayRenderTarget||A.isCompressedArrayTexture?r.TEXTURE_2D_ARRAY:r.TEXTURE_2D}function M(A,y,N,Y,K=!1){if(A!==null){if(r[A]!==void 0)return r[A];we("WebGLRenderer: Attempt to use non-existing WebGL internal format '"+A+"'")}let q=y;if(y===r.RED&&(N===r.FLOAT&&(q=r.R32F),N===r.HALF_FLOAT&&(q=r.R16F),N===r.UNSIGNED_BYTE&&(q=r.R8)),y===r.RED_INTEGER&&(N===r.UNSIGNED_BYTE&&(q=r.R8UI),N===r.UNSIGNED_SHORT&&(q=r.R16UI),N===r.UNSIGNED_INT&&(q=r.R32UI),N===r.BYTE&&(q=r.R8I),N===r.SHORT&&(q=r.R16I),N===r.INT&&(q=r.R32I)),y===r.RG&&(N===r.FLOAT&&(q=r.RG32F),N===r.HALF_FLOAT&&(q=r.RG16F),N===r.UNSIGNED_BYTE&&(q=r.RG8)),y===r.RG_INTEGER&&(N===r.UNSIGNED_BYTE&&(q=r.RG8UI),N===r.UNSIGNED_SHORT&&(q=r.RG16UI),N===r.UNSIGNED_INT&&(q=r.RG32UI),N===r.BYTE&&(q=r.RG8I),N===r.SHORT&&(q=r.RG16I),N===r.INT&&(q=r.RG32I)),y===r.RGB_INTEGER&&(N===r.UNSIGNED_BYTE&&(q=r.RGB8UI),N===r.UNSIGNED_SHORT&&(q=r.RGB16UI),N===r.UNSIGNED_INT&&(q=r.RGB32UI),N===r.BYTE&&(q=r.RGB8I),N===r.SHORT&&(q=r.RGB16I),N===r.INT&&(q=r.RGB32I)),y===r.RGBA_INTEGER&&(N===r.UNSIGNED_BYTE&&(q=r.RGBA8UI),N===r.UNSIGNED_SHORT&&(q=r.RGBA16UI),N===r.UNSIGNED_INT&&(q=r.RGBA32UI),N===r.BYTE&&(q=r.RGBA8I),N===r.SHORT&&(q=r.RGBA16I),N===r.INT&&(q=r.RGBA32I)),y===r.RGB&&(N===r.UNSIGNED_INT_5_9_9_9_REV&&(q=r.RGB9_E5),N===r.UNSIGNED_INT_10F_11F_11F_REV&&(q=r.R11F_G11F_B10F)),y===r.RGBA){const ge=K?qr:We.getTransfer(Y);N===r.FLOAT&&(q=r.RGBA32F),N===r.HALF_FLOAT&&(q=r.RGBA16F),N===r.UNSIGNED_BYTE&&(q=ge===Je?r.SRGB8_ALPHA8:r.RGBA8),N===r.UNSIGNED_SHORT_4_4_4_4&&(q=r.RGBA4),N===r.UNSIGNED_SHORT_5_5_5_1&&(q=r.RGB5_A1)}return(q===r.R16F||q===r.R32F||q===r.RG16F||q===r.RG32F||q===r.RGBA16F||q===r.RGBA32F)&&e.get("EXT_color_buffer_float"),q}function S(A,y){let N;return A?y===null||y===Pn||y===Hs?N=r.DEPTH24_STENCIL8:y===an?N=r.DEPTH32F_STENCIL8:y===Vs&&(N=r.DEPTH24_STENCIL8,we("DepthTexture: 16 bit depth attachment is not supported with stencil. Using 24-bit attachment.")):y===null||y===Pn||y===Hs?N=r.DEPTH_COMPONENT24:y===an?N=r.DEPTH_COMPONENT32F:y===Vs&&(N=r.DEPTH_COMPONENT16),N}function E(A,y){return g(A)===!0||A.isFramebufferTexture&&A.minFilter!==At&&A.minFilter!==_t?Math.log2(Math.max(y.width,y.height))+1:A.mipmaps!==void 0&&A.mipmaps.length>0?A.mipmaps.length:A.isCompressedTexture&&Array.isArray(A.image)?y.mipmaps.length:1}function T(A){const y=A.target;y.removeEventListener("dispose",T),v(y),y.isVideoTexture&&f.delete(y)}function P(A){const y=A.target;y.removeEventListener("dispose",P),U(y)}function v(A){const y=n.get(A);if(y.__webglInit===void 0)return;const N=A.source,Y=h.get(N);if(Y){const K=Y[y.__cacheKey];K.usedTimes--,K.usedTimes===0&&b(A),Object.keys(Y).length===0&&h.delete(N)}n.remove(A)}function b(A){const y=n.get(A);r.deleteTexture(y.__webglTexture);const N=A.source,Y=h.get(N);delete Y[y.__cacheKey],a.memory.textures--}function U(A){const y=n.get(A);if(A.depthTexture&&(A.depthTexture.dispose(),n.remove(A.depthTexture)),A.isWebGLCubeRenderTarget)for(let Y=0;Y<6;Y++){if(Array.isArray(y.__webglFramebuffer[Y]))for(let K=0;K<y.__webglFramebuffer[Y].length;K++)r.deleteFramebuffer(y.__webglFramebuffer[Y][K]);else r.deleteFramebuffer(y.__webglFramebuffer[Y]);y.__webglDepthbuffer&&r.deleteRenderbuffer(y.__webglDepthbuffer[Y])}else{if(Array.isArray(y.__webglFramebuffer))for(let Y=0;Y<y.__webglFramebuffer.length;Y++)r.deleteFramebuffer(y.__webglFramebuffer[Y]);else r.deleteFramebuffer(y.__webglFramebuffer);if(y.__webglDepthbuffer&&r.deleteRenderbuffer(y.__webglDepthbuffer),y.__webglMultisampledFramebuffer&&r.deleteFramebuffer(y.__webglMultisampledFramebuffer),y.__webglColorRenderbuffer)for(let Y=0;Y<y.__webglColorRenderbuffer.length;Y++)y.__webglColorRenderbuffer[Y]&&r.deleteRenderbuffer(y.__webglColorRenderbuffer[Y]);y.__webglDepthRenderbuffer&&r.deleteRenderbuffer(y.__webglDepthRenderbuffer)}const N=A.textures;for(let Y=0,K=N.length;Y<K;Y++){const q=n.get(N[Y]);q.__webglTexture&&(r.deleteTexture(q.__webglTexture),a.memory.textures--),n.remove(N[Y])}n.remove(A)}let C=0;function D(){C=0}function O(){const A=C;return A>=i.maxTextures&&we("WebGLTextures: Trying to use "+A+" texture units while this GPU supports only "+i.maxTextures),C+=1,A}function B(A){const y=[];return y.push(A.wrapS),y.push(A.wrapT),y.push(A.wrapR||0),y.push(A.magFilter),y.push(A.minFilter),y.push(A.anisotropy),y.push(A.internalFormat),y.push(A.format),y.push(A.type),y.push(A.generateMipmaps),y.push(A.premultiplyAlpha),y.push(A.flipY),y.push(A.unpackAlignment),y.push(A.colorSpace),y.join()}function G(A,y){const N=n.get(A);if(A.isVideoTexture&&Qe(A),A.isRenderTargetTexture===!1&&A.isExternalTexture!==!0&&A.version>0&&N.__version!==A.version){const Y=A.image;if(Y===null)we("WebGLRenderer: Texture marked for update but no image data found.");else if(Y.complete===!1)we("WebGLRenderer: Texture marked for update but image is incomplete");else{$(N,A,y);return}}else A.isExternalTexture&&(N.__webglTexture=A.sourceTexture?A.sourceTexture:null);t.bindTexture(r.TEXTURE_2D,N.__webglTexture,r.TEXTURE0+y)}function k(A,y){const N=n.get(A);if(A.isRenderTargetTexture===!1&&A.version>0&&N.__version!==A.version){$(N,A,y);return}else A.isExternalTexture&&(N.__webglTexture=A.sourceTexture?A.sourceTexture:null);t.bindTexture(r.TEXTURE_2D_ARRAY,N.__webglTexture,r.TEXTURE0+y)}function V(A,y){const N=n.get(A);if(A.isRenderTargetTexture===!1&&A.version>0&&N.__version!==A.version){$(N,A,y);return}t.bindTexture(r.TEXTURE_3D,N.__webglTexture,r.TEXTURE0+y)}function Z(A,y){const N=n.get(A);if(A.isCubeDepthTexture!==!0&&A.version>0&&N.__version!==A.version){ne(N,A,y);return}t.bindTexture(r.TEXTURE_CUBE_MAP,N.__webglTexture,r.TEXTURE0+y)}const j={[ns]:r.REPEAT,[Tn]:r.CLAMP_TO_EDGE,[Xr]:r.MIRRORED_REPEAT},ae={[At]:r.NEAREST,[cu]:r.NEAREST_MIPMAP_NEAREST,[Ns]:r.NEAREST_MIPMAP_LINEAR,[_t]:r.LINEAR,[Ur]:r.LINEAR_MIPMAP_NEAREST,[Vn]:r.LINEAR_MIPMAP_LINEAR},ce={[Od]:r.NEVER,[Vd]:r.ALWAYS,[Bd]:r.LESS,[El]:r.LEQUAL,[kd]:r.EQUAL,[Al]:r.GEQUAL,[zd]:r.GREATER,[Gd]:r.NOTEQUAL};function de(A,y){if(y.type===an&&e.has("OES_texture_float_linear")===!1&&(y.magFilter===_t||y.magFilter===Ur||y.magFilter===Ns||y.magFilter===Vn||y.minFilter===_t||y.minFilter===Ur||y.minFilter===Ns||y.minFilter===Vn)&&we("WebGLRenderer: Unable to use linear filtering with floating point textures. OES_texture_float_linear not supported on this device."),r.texParameteri(A,r.TEXTURE_WRAP_S,j[y.wrapS]),r.texParameteri(A,r.TEXTURE_WRAP_T,j[y.wrapT]),(A===r.TEXTURE_3D||A===r.TEXTURE_2D_ARRAY)&&r.texParameteri(A,r.TEXTURE_WRAP_R,j[y.wrapR]),r.texParameteri(A,r.TEXTURE_MAG_FILTER,ae[y.magFilter]),r.texParameteri(A,r.TEXTURE_MIN_FILTER,ae[y.minFilter]),y.compareFunction&&(r.texParameteri(A,r.TEXTURE_COMPARE_MODE,r.COMPARE_REF_TO_TEXTURE),r.texParameteri(A,r.TEXTURE_COMPARE_FUNC,ce[y.compareFunction])),e.has("EXT_texture_filter_anisotropic")===!0){if(y.magFilter===At||y.minFilter!==Ns&&y.minFilter!==Vn||y.type===an&&e.has("OES_texture_float_linear")===!1)return;if(y.anisotropy>1||n.get(y).__currentAnisotropy){const N=e.get("EXT_texture_filter_anisotropic");r.texParameterf(A,N.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(y.anisotropy,i.getMaxAnisotropy())),n.get(y).__currentAnisotropy=y.anisotropy}}}function Ne(A,y){let N=!1;A.__webglInit===void 0&&(A.__webglInit=!0,y.addEventListener("dispose",T));const Y=y.source;let K=h.get(Y);K===void 0&&(K={},h.set(Y,K));const q=B(y);if(q!==A.__cacheKey){K[q]===void 0&&(K[q]={texture:r.createTexture(),usedTimes:0},a.memory.textures++,N=!0),K[q].usedTimes++;const ge=K[A.__cacheKey];ge!==void 0&&(K[A.__cacheKey].usedTimes--,ge.usedTimes===0&&b(y)),A.__cacheKey=q,A.__webglTexture=K[q].texture}return N}function qe(A,y,N){return Math.floor(Math.floor(A/N)/y)}function Ze(A,y,N,Y){const q=A.updateRanges;if(q.length===0)t.texSubImage2D(r.TEXTURE_2D,0,0,0,y.width,y.height,N,Y,y.data);else{q.sort((Q,ee)=>Q.start-ee.start);let ge=0;for(let Q=1;Q<q.length;Q++){const ee=q[ge],_e=q[Q],ve=ee.start+ee.count,fe=qe(_e.start,y.width,4),ze=qe(ee.start,y.width,4);_e.start<=ve+1&&fe===ze&&qe(_e.start+_e.count-1,y.width,4)===fe?ee.count=Math.max(ee.count,_e.start+_e.count-ee.start):(++ge,q[ge]=_e)}q.length=ge+1;const ie=r.getParameter(r.UNPACK_ROW_LENGTH),Ae=r.getParameter(r.UNPACK_SKIP_PIXELS),Ce=r.getParameter(r.UNPACK_SKIP_ROWS);r.pixelStorei(r.UNPACK_ROW_LENGTH,y.width);for(let Q=0,ee=q.length;Q<ee;Q++){const _e=q[Q],ve=Math.floor(_e.start/4),fe=Math.ceil(_e.count/4),ze=ve%y.width,L=Math.floor(ve/y.width),se=fe,te=1;r.pixelStorei(r.UNPACK_SKIP_PIXELS,ze),r.pixelStorei(r.UNPACK_SKIP_ROWS,L),t.texSubImage2D(r.TEXTURE_2D,0,ze,L,se,te,N,Y,y.data)}A.clearUpdateRanges(),r.pixelStorei(r.UNPACK_ROW_LENGTH,ie),r.pixelStorei(r.UNPACK_SKIP_PIXELS,Ae),r.pixelStorei(r.UNPACK_SKIP_ROWS,Ce)}}function $(A,y,N){let Y=r.TEXTURE_2D;(y.isDataArrayTexture||y.isCompressedArrayTexture)&&(Y=r.TEXTURE_2D_ARRAY),y.isData3DTexture&&(Y=r.TEXTURE_3D);const K=Ne(A,y),q=y.source;t.bindTexture(Y,A.__webglTexture,r.TEXTURE0+N);const ge=n.get(q);if(q.version!==ge.__version||K===!0){t.activeTexture(r.TEXTURE0+N);const ie=We.getPrimaries(We.workingColorSpace),Ae=y.colorSpace===ai?null:We.getPrimaries(y.colorSpace),Ce=y.colorSpace===ai||ie===Ae?r.NONE:r.BROWSER_DEFAULT_WEBGL;r.pixelStorei(r.UNPACK_FLIP_Y_WEBGL,y.flipY),r.pixelStorei(r.UNPACK_PREMULTIPLY_ALPHA_WEBGL,y.premultiplyAlpha),r.pixelStorei(r.UNPACK_ALIGNMENT,y.unpackAlignment),r.pixelStorei(r.UNPACK_COLORSPACE_CONVERSION_WEBGL,Ce);let Q=_(y.image,!1,i.maxTextureSize);Q=dt(y,Q);const ee=s.convert(y.format,y.colorSpace),_e=s.convert(y.type);let ve=M(y.internalFormat,ee,_e,y.colorSpace,y.isVideoTexture);de(Y,y);let fe;const ze=y.mipmaps,L=y.isVideoTexture!==!0,se=ge.__version===void 0||K===!0,te=q.dataReady,me=E(y,Q);if(y.isDepthTexture)ve=S(y.format===Si,y.type),se&&(L?t.texStorage2D(r.TEXTURE_2D,1,ve,Q.width,Q.height):t.texImage2D(r.TEXTURE_2D,0,ve,Q.width,Q.height,0,ee,_e,null));else if(y.isDataTexture)if(ze.length>0){L&&se&&t.texStorage2D(r.TEXTURE_2D,me,ve,ze[0].width,ze[0].height);for(let J=0,X=ze.length;J<X;J++)fe=ze[J],L?te&&t.texSubImage2D(r.TEXTURE_2D,J,0,0,fe.width,fe.height,ee,_e,fe.data):t.texImage2D(r.TEXTURE_2D,J,ve,fe.width,fe.height,0,ee,_e,fe.data);y.generateMipmaps=!1}else L?(se&&t.texStorage2D(r.TEXTURE_2D,me,ve,Q.width,Q.height),te&&Ze(y,Q,ee,_e)):t.texImage2D(r.TEXTURE_2D,0,ve,Q.width,Q.height,0,ee,_e,Q.data);else if(y.isCompressedTexture)if(y.isCompressedArrayTexture){L&&se&&t.texStorage3D(r.TEXTURE_2D_ARRAY,me,ve,ze[0].width,ze[0].height,Q.depth);for(let J=0,X=ze.length;J<X;J++)if(fe=ze[J],y.format!==Jt)if(ee!==null)if(L){if(te)if(y.layerUpdates.size>0){const xe=Zc(fe.width,fe.height,y.format,y.type);for(const Le of y.layerUpdates){const ft=fe.data.subarray(Le*xe/fe.data.BYTES_PER_ELEMENT,(Le+1)*xe/fe.data.BYTES_PER_ELEMENT);t.compressedTexSubImage3D(r.TEXTURE_2D_ARRAY,J,0,0,Le,fe.width,fe.height,1,ee,ft)}y.clearLayerUpdates()}else t.compressedTexSubImage3D(r.TEXTURE_2D_ARRAY,J,0,0,0,fe.width,fe.height,Q.depth,ee,fe.data)}else t.compressedTexImage3D(r.TEXTURE_2D_ARRAY,J,ve,fe.width,fe.height,Q.depth,0,fe.data,0,0);else we("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()");else L?te&&t.texSubImage3D(r.TEXTURE_2D_ARRAY,J,0,0,0,fe.width,fe.height,Q.depth,ee,_e,fe.data):t.texImage3D(r.TEXTURE_2D_ARRAY,J,ve,fe.width,fe.height,Q.depth,0,ee,_e,fe.data)}else{L&&se&&t.texStorage2D(r.TEXTURE_2D,me,ve,ze[0].width,ze[0].height);for(let J=0,X=ze.length;J<X;J++)fe=ze[J],y.format!==Jt?ee!==null?L?te&&t.compressedTexSubImage2D(r.TEXTURE_2D,J,0,0,fe.width,fe.height,ee,fe.data):t.compressedTexImage2D(r.TEXTURE_2D,J,ve,fe.width,fe.height,0,fe.data):we("WebGLRenderer: Attempt to load unsupported compressed texture format in .uploadTexture()"):L?te&&t.texSubImage2D(r.TEXTURE_2D,J,0,0,fe.width,fe.height,ee,_e,fe.data):t.texImage2D(r.TEXTURE_2D,J,ve,fe.width,fe.height,0,ee,_e,fe.data)}else if(y.isDataArrayTexture)if(L){if(se&&t.texStorage3D(r.TEXTURE_2D_ARRAY,me,ve,Q.width,Q.height,Q.depth),te)if(y.layerUpdates.size>0){const J=Zc(Q.width,Q.height,y.format,y.type);for(const X of y.layerUpdates){const xe=Q.data.subarray(X*J/Q.data.BYTES_PER_ELEMENT,(X+1)*J/Q.data.BYTES_PER_ELEMENT);t.texSubImage3D(r.TEXTURE_2D_ARRAY,0,0,0,X,Q.width,Q.height,1,ee,_e,xe)}y.clearLayerUpdates()}else t.texSubImage3D(r.TEXTURE_2D_ARRAY,0,0,0,0,Q.width,Q.height,Q.depth,ee,_e,Q.data)}else t.texImage3D(r.TEXTURE_2D_ARRAY,0,ve,Q.width,Q.height,Q.depth,0,ee,_e,Q.data);else if(y.isData3DTexture)L?(se&&t.texStorage3D(r.TEXTURE_3D,me,ve,Q.width,Q.height,Q.depth),te&&t.texSubImage3D(r.TEXTURE_3D,0,0,0,0,Q.width,Q.height,Q.depth,ee,_e,Q.data)):t.texImage3D(r.TEXTURE_3D,0,ve,Q.width,Q.height,Q.depth,0,ee,_e,Q.data);else if(y.isFramebufferTexture){if(se)if(L)t.texStorage2D(r.TEXTURE_2D,me,ve,Q.width,Q.height);else{let J=Q.width,X=Q.height;for(let xe=0;xe<me;xe++)t.texImage2D(r.TEXTURE_2D,xe,ve,J,X,0,ee,_e,null),J>>=1,X>>=1}}else if(ze.length>0){if(L&&se){const J=Me(ze[0]);t.texStorage2D(r.TEXTURE_2D,me,ve,J.width,J.height)}for(let J=0,X=ze.length;J<X;J++)fe=ze[J],L?te&&t.texSubImage2D(r.TEXTURE_2D,J,0,0,ee,_e,fe):t.texImage2D(r.TEXTURE_2D,J,ve,ee,_e,fe);y.generateMipmaps=!1}else if(L){if(se){const J=Me(Q);t.texStorage2D(r.TEXTURE_2D,me,ve,J.width,J.height)}te&&t.texSubImage2D(r.TEXTURE_2D,0,0,0,ee,_e,Q)}else t.texImage2D(r.TEXTURE_2D,0,ve,ee,_e,Q);g(y)&&m(Y),ge.__version=q.version,y.onUpdate&&y.onUpdate(y)}A.__version=y.version}function ne(A,y,N){if(y.image.length!==6)return;const Y=Ne(A,y),K=y.source;t.bindTexture(r.TEXTURE_CUBE_MAP,A.__webglTexture,r.TEXTURE0+N);const q=n.get(K);if(K.version!==q.__version||Y===!0){t.activeTexture(r.TEXTURE0+N);const ge=We.getPrimaries(We.workingColorSpace),ie=y.colorSpace===ai?null:We.getPrimaries(y.colorSpace),Ae=y.colorSpace===ai||ge===ie?r.NONE:r.BROWSER_DEFAULT_WEBGL;r.pixelStorei(r.UNPACK_FLIP_Y_WEBGL,y.flipY),r.pixelStorei(r.UNPACK_PREMULTIPLY_ALPHA_WEBGL,y.premultiplyAlpha),r.pixelStorei(r.UNPACK_ALIGNMENT,y.unpackAlignment),r.pixelStorei(r.UNPACK_COLORSPACE_CONVERSION_WEBGL,Ae);const Ce=y.isCompressedTexture||y.image[0].isCompressedTexture,Q=y.image[0]&&y.image[0].isDataTexture,ee=[];for(let X=0;X<6;X++)!Ce&&!Q?ee[X]=_(y.image[X],!0,i.maxCubemapSize):ee[X]=Q?y.image[X].image:y.image[X],ee[X]=dt(y,ee[X]);const _e=ee[0],ve=s.convert(y.format,y.colorSpace),fe=s.convert(y.type),ze=M(y.internalFormat,ve,fe,y.colorSpace),L=y.isVideoTexture!==!0,se=q.__version===void 0||Y===!0,te=K.dataReady;let me=E(y,_e);de(r.TEXTURE_CUBE_MAP,y);let J;if(Ce){L&&se&&t.texStorage2D(r.TEXTURE_CUBE_MAP,me,ze,_e.width,_e.height);for(let X=0;X<6;X++){J=ee[X].mipmaps;for(let xe=0;xe<J.length;xe++){const Le=J[xe];y.format!==Jt?ve!==null?L?te&&t.compressedTexSubImage2D(r.TEXTURE_CUBE_MAP_POSITIVE_X+X,xe,0,0,Le.width,Le.height,ve,Le.data):t.compressedTexImage2D(r.TEXTURE_CUBE_MAP_POSITIVE_X+X,xe,ze,Le.width,Le.height,0,Le.data):we("WebGLRenderer: Attempt to load unsupported compressed texture format in .setTextureCube()"):L?te&&t.texSubImage2D(r.TEXTURE_CUBE_MAP_POSITIVE_X+X,xe,0,0,Le.width,Le.height,ve,fe,Le.data):t.texImage2D(r.TEXTURE_CUBE_MAP_POSITIVE_X+X,xe,ze,Le.width,Le.height,0,ve,fe,Le.data)}}}else{if(J=y.mipmaps,L&&se){J.length>0&&me++;const X=Me(ee[0]);t.texStorage2D(r.TEXTURE_CUBE_MAP,me,ze,X.width,X.height)}for(let X=0;X<6;X++)if(Q){L?te&&t.texSubImage2D(r.TEXTURE_CUBE_MAP_POSITIVE_X+X,0,0,0,ee[X].width,ee[X].height,ve,fe,ee[X].data):t.texImage2D(r.TEXTURE_CUBE_MAP_POSITIVE_X+X,0,ze,ee[X].width,ee[X].height,0,ve,fe,ee[X].data);for(let xe=0;xe<J.length;xe++){const ft=J[xe].image[X].image;L?te&&t.texSubImage2D(r.TEXTURE_CUBE_MAP_POSITIVE_X+X,xe+1,0,0,ft.width,ft.height,ve,fe,ft.data):t.texImage2D(r.TEXTURE_CUBE_MAP_POSITIVE_X+X,xe+1,ze,ft.width,ft.height,0,ve,fe,ft.data)}}else{L?te&&t.texSubImage2D(r.TEXTURE_CUBE_MAP_POSITIVE_X+X,0,0,0,ve,fe,ee[X]):t.texImage2D(r.TEXTURE_CUBE_MAP_POSITIVE_X+X,0,ze,ve,fe,ee[X]);for(let xe=0;xe<J.length;xe++){const Le=J[xe];L?te&&t.texSubImage2D(r.TEXTURE_CUBE_MAP_POSITIVE_X+X,xe+1,0,0,ve,fe,Le.image[X]):t.texImage2D(r.TEXTURE_CUBE_MAP_POSITIVE_X+X,xe+1,ze,ve,fe,Le.image[X])}}}g(y)&&m(r.TEXTURE_CUBE_MAP),q.__version=K.version,y.onUpdate&&y.onUpdate(y)}A.__version=y.version}function re(A,y,N,Y,K,q){const ge=s.convert(N.format,N.colorSpace),ie=s.convert(N.type),Ae=M(N.internalFormat,ge,ie,N.colorSpace),Ce=n.get(y),Q=n.get(N);if(Q.__renderTarget=y,!Ce.__hasExternalTextures){const ee=Math.max(1,y.width>>q),_e=Math.max(1,y.height>>q);K===r.TEXTURE_3D||K===r.TEXTURE_2D_ARRAY?t.texImage3D(K,q,Ae,ee,_e,y.depth,0,ge,ie,null):t.texImage2D(K,q,Ae,ee,_e,0,ge,ie,null)}t.bindFramebuffer(r.FRAMEBUFFER,A),wt(y)?l.framebufferTexture2DMultisampleEXT(r.FRAMEBUFFER,Y,K,Q.__webglTexture,0,I(y)):(K===r.TEXTURE_2D||K>=r.TEXTURE_CUBE_MAP_POSITIVE_X&&K<=r.TEXTURE_CUBE_MAP_NEGATIVE_Z)&&r.framebufferTexture2D(r.FRAMEBUFFER,Y,K,Q.__webglTexture,q),t.bindFramebuffer(r.FRAMEBUFFER,null)}function Ue(A,y,N){if(r.bindRenderbuffer(r.RENDERBUFFER,A),y.depthBuffer){const Y=y.depthTexture,K=Y&&Y.isDepthTexture?Y.type:null,q=S(y.stencilBuffer,K),ge=y.stencilBuffer?r.DEPTH_STENCIL_ATTACHMENT:r.DEPTH_ATTACHMENT;wt(y)?l.renderbufferStorageMultisampleEXT(r.RENDERBUFFER,I(y),q,y.width,y.height):N?r.renderbufferStorageMultisample(r.RENDERBUFFER,I(y),q,y.width,y.height):r.renderbufferStorage(r.RENDERBUFFER,q,y.width,y.height),r.framebufferRenderbuffer(r.FRAMEBUFFER,ge,r.RENDERBUFFER,A)}else{const Y=y.textures;for(let K=0;K<Y.length;K++){const q=Y[K],ge=s.convert(q.format,q.colorSpace),ie=s.convert(q.type),Ae=M(q.internalFormat,ge,ie,q.colorSpace);wt(y)?l.renderbufferStorageMultisampleEXT(r.RENDERBUFFER,I(y),Ae,y.width,y.height):N?r.renderbufferStorageMultisample(r.RENDERBUFFER,I(y),Ae,y.width,y.height):r.renderbufferStorage(r.RENDERBUFFER,Ae,y.width,y.height)}}r.bindRenderbuffer(r.RENDERBUFFER,null)}function Re(A,y,N){const Y=y.isWebGLCubeRenderTarget===!0;if(t.bindFramebuffer(r.FRAMEBUFFER,A),!(y.depthTexture&&y.depthTexture.isDepthTexture))throw new Error("renderTarget.depthTexture must be an instance of THREE.DepthTexture");const K=n.get(y.depthTexture);if(K.__renderTarget=y,(!K.__webglTexture||y.depthTexture.image.width!==y.width||y.depthTexture.image.height!==y.height)&&(y.depthTexture.image.width=y.width,y.depthTexture.image.height=y.height,y.depthTexture.needsUpdate=!0),Y){if(K.__webglInit===void 0&&(K.__webglInit=!0,y.depthTexture.addEventListener("dispose",T)),K.__webglTexture===void 0){K.__webglTexture=r.createTexture(),t.bindTexture(r.TEXTURE_CUBE_MAP,K.__webglTexture),de(r.TEXTURE_CUBE_MAP,y.depthTexture);const Ce=s.convert(y.depthTexture.format),Q=s.convert(y.depthTexture.type);let ee;y.depthTexture.format===Xn?ee=r.DEPTH_COMPONENT24:y.depthTexture.format===Si&&(ee=r.DEPTH24_STENCIL8);for(let _e=0;_e<6;_e++)r.texImage2D(r.TEXTURE_CUBE_MAP_POSITIVE_X+_e,0,ee,y.width,y.height,0,Ce,Q,null)}}else G(y.depthTexture,0);const q=K.__webglTexture,ge=I(y),ie=Y?r.TEXTURE_CUBE_MAP_POSITIVE_X+N:r.TEXTURE_2D,Ae=y.depthTexture.format===Si?r.DEPTH_STENCIL_ATTACHMENT:r.DEPTH_ATTACHMENT;if(y.depthTexture.format===Xn)wt(y)?l.framebufferTexture2DMultisampleEXT(r.FRAMEBUFFER,Ae,ie,q,0,ge):r.framebufferTexture2D(r.FRAMEBUFFER,Ae,ie,q,0);else if(y.depthTexture.format===Si)wt(y)?l.framebufferTexture2DMultisampleEXT(r.FRAMEBUFFER,Ae,ie,q,0,ge):r.framebufferTexture2D(r.FRAMEBUFFER,Ae,ie,q,0);else throw new Error("Unknown depthTexture format")}function Ie(A){const y=n.get(A),N=A.isWebGLCubeRenderTarget===!0;if(y.__boundDepthTexture!==A.depthTexture){const Y=A.depthTexture;if(y.__depthDisposeCallback&&y.__depthDisposeCallback(),Y){const K=()=>{delete y.__boundDepthTexture,delete y.__depthDisposeCallback,Y.removeEventListener("dispose",K)};Y.addEventListener("dispose",K),y.__depthDisposeCallback=K}y.__boundDepthTexture=Y}if(A.depthTexture&&!y.__autoAllocateDepthBuffer)if(N)for(let Y=0;Y<6;Y++)Re(y.__webglFramebuffer[Y],A,Y);else{const Y=A.texture.mipmaps;Y&&Y.length>0?Re(y.__webglFramebuffer[0],A,0):Re(y.__webglFramebuffer,A,0)}else if(N){y.__webglDepthbuffer=[];for(let Y=0;Y<6;Y++)if(t.bindFramebuffer(r.FRAMEBUFFER,y.__webglFramebuffer[Y]),y.__webglDepthbuffer[Y]===void 0)y.__webglDepthbuffer[Y]=r.createRenderbuffer(),Ue(y.__webglDepthbuffer[Y],A,!1);else{const K=A.stencilBuffer?r.DEPTH_STENCIL_ATTACHMENT:r.DEPTH_ATTACHMENT,q=y.__webglDepthbuffer[Y];r.bindRenderbuffer(r.RENDERBUFFER,q),r.framebufferRenderbuffer(r.FRAMEBUFFER,K,r.RENDERBUFFER,q)}}else{const Y=A.texture.mipmaps;if(Y&&Y.length>0?t.bindFramebuffer(r.FRAMEBUFFER,y.__webglFramebuffer[0]):t.bindFramebuffer(r.FRAMEBUFFER,y.__webglFramebuffer),y.__webglDepthbuffer===void 0)y.__webglDepthbuffer=r.createRenderbuffer(),Ue(y.__webglDepthbuffer,A,!1);else{const K=A.stencilBuffer?r.DEPTH_STENCIL_ATTACHMENT:r.DEPTH_ATTACHMENT,q=y.__webglDepthbuffer;r.bindRenderbuffer(r.RENDERBUFFER,q),r.framebufferRenderbuffer(r.FRAMEBUFFER,K,r.RENDERBUFFER,q)}}t.bindFramebuffer(r.FRAMEBUFFER,null)}function Lt(A,y,N){const Y=n.get(A);y!==void 0&&re(Y.__webglFramebuffer,A,A.texture,r.COLOR_ATTACHMENT0,r.TEXTURE_2D,0),N!==void 0&&Ie(A)}function Ye(A){const y=A.texture,N=n.get(A),Y=n.get(y);A.addEventListener("dispose",P);const K=A.textures,q=A.isWebGLCubeRenderTarget===!0,ge=K.length>1;if(ge||(Y.__webglTexture===void 0&&(Y.__webglTexture=r.createTexture()),Y.__version=y.version,a.memory.textures++),q){N.__webglFramebuffer=[];for(let ie=0;ie<6;ie++)if(y.mipmaps&&y.mipmaps.length>0){N.__webglFramebuffer[ie]=[];for(let Ae=0;Ae<y.mipmaps.length;Ae++)N.__webglFramebuffer[ie][Ae]=r.createFramebuffer()}else N.__webglFramebuffer[ie]=r.createFramebuffer()}else{if(y.mipmaps&&y.mipmaps.length>0){N.__webglFramebuffer=[];for(let ie=0;ie<y.mipmaps.length;ie++)N.__webglFramebuffer[ie]=r.createFramebuffer()}else N.__webglFramebuffer=r.createFramebuffer();if(ge)for(let ie=0,Ae=K.length;ie<Ae;ie++){const Ce=n.get(K[ie]);Ce.__webglTexture===void 0&&(Ce.__webglTexture=r.createTexture(),a.memory.textures++)}if(A.samples>0&&wt(A)===!1){N.__webglMultisampledFramebuffer=r.createFramebuffer(),N.__webglColorRenderbuffer=[],t.bindFramebuffer(r.FRAMEBUFFER,N.__webglMultisampledFramebuffer);for(let ie=0;ie<K.length;ie++){const Ae=K[ie];N.__webglColorRenderbuffer[ie]=r.createRenderbuffer(),r.bindRenderbuffer(r.RENDERBUFFER,N.__webglColorRenderbuffer[ie]);const Ce=s.convert(Ae.format,Ae.colorSpace),Q=s.convert(Ae.type),ee=M(Ae.internalFormat,Ce,Q,Ae.colorSpace,A.isXRRenderTarget===!0),_e=I(A);r.renderbufferStorageMultisample(r.RENDERBUFFER,_e,ee,A.width,A.height),r.framebufferRenderbuffer(r.FRAMEBUFFER,r.COLOR_ATTACHMENT0+ie,r.RENDERBUFFER,N.__webglColorRenderbuffer[ie])}r.bindRenderbuffer(r.RENDERBUFFER,null),A.depthBuffer&&(N.__webglDepthRenderbuffer=r.createRenderbuffer(),Ue(N.__webglDepthRenderbuffer,A,!0)),t.bindFramebuffer(r.FRAMEBUFFER,null)}}if(q){t.bindTexture(r.TEXTURE_CUBE_MAP,Y.__webglTexture),de(r.TEXTURE_CUBE_MAP,y);for(let ie=0;ie<6;ie++)if(y.mipmaps&&y.mipmaps.length>0)for(let Ae=0;Ae<y.mipmaps.length;Ae++)re(N.__webglFramebuffer[ie][Ae],A,y,r.COLOR_ATTACHMENT0,r.TEXTURE_CUBE_MAP_POSITIVE_X+ie,Ae);else re(N.__webglFramebuffer[ie],A,y,r.COLOR_ATTACHMENT0,r.TEXTURE_CUBE_MAP_POSITIVE_X+ie,0);g(y)&&m(r.TEXTURE_CUBE_MAP),t.unbindTexture()}else if(ge){for(let ie=0,Ae=K.length;ie<Ae;ie++){const Ce=K[ie],Q=n.get(Ce);let ee=r.TEXTURE_2D;(A.isWebGL3DRenderTarget||A.isWebGLArrayRenderTarget)&&(ee=A.isWebGL3DRenderTarget?r.TEXTURE_3D:r.TEXTURE_2D_ARRAY),t.bindTexture(ee,Q.__webglTexture),de(ee,Ce),re(N.__webglFramebuffer,A,Ce,r.COLOR_ATTACHMENT0+ie,ee,0),g(Ce)&&m(ee)}t.unbindTexture()}else{let ie=r.TEXTURE_2D;if((A.isWebGL3DRenderTarget||A.isWebGLArrayRenderTarget)&&(ie=A.isWebGL3DRenderTarget?r.TEXTURE_3D:r.TEXTURE_2D_ARRAY),t.bindTexture(ie,Y.__webglTexture),de(ie,y),y.mipmaps&&y.mipmaps.length>0)for(let Ae=0;Ae<y.mipmaps.length;Ae++)re(N.__webglFramebuffer[Ae],A,y,r.COLOR_ATTACHMENT0,ie,Ae);else re(N.__webglFramebuffer,A,y,r.COLOR_ATTACHMENT0,ie,0);g(y)&&m(ie),t.unbindTexture()}A.depthBuffer&&Ie(A)}function et(A){const y=A.textures;for(let N=0,Y=y.length;N<Y;N++){const K=y[N];if(g(K)){const q=x(A),ge=n.get(K).__webglTexture;t.bindTexture(q,ge),m(q),t.unbindTexture()}}}const ct=[],ke=[];function Mt(A){if(A.samples>0){if(wt(A)===!1){const y=A.textures,N=A.width,Y=A.height;let K=r.COLOR_BUFFER_BIT;const q=A.stencilBuffer?r.DEPTH_STENCIL_ATTACHMENT:r.DEPTH_ATTACHMENT,ge=n.get(A),ie=y.length>1;if(ie)for(let Ce=0;Ce<y.length;Ce++)t.bindFramebuffer(r.FRAMEBUFFER,ge.__webglMultisampledFramebuffer),r.framebufferRenderbuffer(r.FRAMEBUFFER,r.COLOR_ATTACHMENT0+Ce,r.RENDERBUFFER,null),t.bindFramebuffer(r.FRAMEBUFFER,ge.__webglFramebuffer),r.framebufferTexture2D(r.DRAW_FRAMEBUFFER,r.COLOR_ATTACHMENT0+Ce,r.TEXTURE_2D,null,0);t.bindFramebuffer(r.READ_FRAMEBUFFER,ge.__webglMultisampledFramebuffer);const Ae=A.texture.mipmaps;Ae&&Ae.length>0?t.bindFramebuffer(r.DRAW_FRAMEBUFFER,ge.__webglFramebuffer[0]):t.bindFramebuffer(r.DRAW_FRAMEBUFFER,ge.__webglFramebuffer);for(let Ce=0;Ce<y.length;Ce++){if(A.resolveDepthBuffer&&(A.depthBuffer&&(K|=r.DEPTH_BUFFER_BIT),A.stencilBuffer&&A.resolveStencilBuffer&&(K|=r.STENCIL_BUFFER_BIT)),ie){r.framebufferRenderbuffer(r.READ_FRAMEBUFFER,r.COLOR_ATTACHMENT0,r.RENDERBUFFER,ge.__webglColorRenderbuffer[Ce]);const Q=n.get(y[Ce]).__webglTexture;r.framebufferTexture2D(r.DRAW_FRAMEBUFFER,r.COLOR_ATTACHMENT0,r.TEXTURE_2D,Q,0)}r.blitFramebuffer(0,0,N,Y,0,0,N,Y,K,r.NEAREST),c===!0&&(ct.length=0,ke.length=0,ct.push(r.COLOR_ATTACHMENT0+Ce),A.depthBuffer&&A.resolveDepthBuffer===!1&&(ct.push(q),ke.push(q),r.invalidateFramebuffer(r.DRAW_FRAMEBUFFER,ke)),r.invalidateFramebuffer(r.READ_FRAMEBUFFER,ct))}if(t.bindFramebuffer(r.READ_FRAMEBUFFER,null),t.bindFramebuffer(r.DRAW_FRAMEBUFFER,null),ie)for(let Ce=0;Ce<y.length;Ce++){t.bindFramebuffer(r.FRAMEBUFFER,ge.__webglMultisampledFramebuffer),r.framebufferRenderbuffer(r.FRAMEBUFFER,r.COLOR_ATTACHMENT0+Ce,r.RENDERBUFFER,ge.__webglColorRenderbuffer[Ce]);const Q=n.get(y[Ce]).__webglTexture;t.bindFramebuffer(r.FRAMEBUFFER,ge.__webglFramebuffer),r.framebufferTexture2D(r.DRAW_FRAMEBUFFER,r.COLOR_ATTACHMENT0+Ce,r.TEXTURE_2D,Q,0)}t.bindFramebuffer(r.DRAW_FRAMEBUFFER,ge.__webglMultisampledFramebuffer)}else if(A.depthBuffer&&A.resolveDepthBuffer===!1&&c){const y=A.stencilBuffer?r.DEPTH_STENCIL_ATTACHMENT:r.DEPTH_ATTACHMENT;r.invalidateFramebuffer(r.DRAW_FRAMEBUFFER,[y])}}}function I(A){return Math.min(i.maxSamples,A.samples)}function wt(A){const y=n.get(A);return A.samples>0&&e.has("WEBGL_multisampled_render_to_texture")===!0&&y.__useRenderToTexture!==!1}function Qe(A){const y=a.render.frame;f.get(A)!==y&&(f.set(A,y),A.update())}function dt(A,y){const N=A.colorSpace,Y=A.format,K=A.type;return A.isCompressedTexture===!0||A.isVideoTexture===!0||N!==Xt&&N!==ai&&(We.getTransfer(N)===Je?(Y!==Jt||K!==Yt)&&we("WebGLTextures: sRGB encoded textures have to use RGBAFormat and UnsignedByteType."):Pe("WebGLTextures: Unsupported texture color space:",N)),y}function Me(A){return typeof HTMLImageElement<"u"&&A instanceof HTMLImageElement?(u.width=A.naturalWidth||A.width,u.height=A.naturalHeight||A.height):typeof VideoFrame<"u"&&A instanceof VideoFrame?(u.width=A.displayWidth,u.height=A.displayHeight):(u.width=A.width,u.height=A.height),u}this.allocateTextureUnit=O,this.resetTextureUnits=D,this.setTexture2D=G,this.setTexture2DArray=k,this.setTexture3D=V,this.setTextureCube=Z,this.rebindTextures=Lt,this.setupRenderTarget=Ye,this.updateRenderTargetMipmap=et,this.updateMultisampleRenderTarget=Mt,this.setupDepthRenderbuffer=Ie,this.setupFrameBufferTexture=re,this.useMultisampledRTT=wt,this.isReversedDepthBuffer=function(){return t.buffers.depth.getReversed()}}function ux(r,e){function t(n,i=ai){let s;const a=We.getTransfer(i);if(n===Yt)return r.UNSIGNED_BYTE;if(n===yl)return r.UNSIGNED_SHORT_4_4_4_4;if(n===Ml)return r.UNSIGNED_SHORT_5_5_5_1;if(n===du)return r.UNSIGNED_INT_5_9_9_9_REV;if(n===fu)return r.UNSIGNED_INT_10F_11F_11F_REV;if(n===hu)return r.BYTE;if(n===uu)return r.SHORT;if(n===Vs)return r.UNSIGNED_SHORT;if(n===vl)return r.INT;if(n===Pn)return r.UNSIGNED_INT;if(n===an)return r.FLOAT;if(n===$t)return r.HALF_FLOAT;if(n===pu)return r.ALPHA;if(n===mu)return r.RGB;if(n===Jt)return r.RGBA;if(n===Xn)return r.DEPTH_COMPONENT;if(n===Si)return r.DEPTH_STENCIL;if(n===ea)return r.RED;if(n===Sl)return r.RED_INTEGER;if(n===is)return r.RG;if(n===bl)return r.RG_INTEGER;if(n===wl)return r.RGBA_INTEGER;if(n===Or||n===Br||n===kr||n===zr)if(a===Je)if(s=e.get("WEBGL_compressed_texture_s3tc_srgb"),s!==null){if(n===Or)return s.COMPRESSED_SRGB_S3TC_DXT1_EXT;if(n===Br)return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT1_EXT;if(n===kr)return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT3_EXT;if(n===zr)return s.COMPRESSED_SRGB_ALPHA_S3TC_DXT5_EXT}else return null;else if(s=e.get("WEBGL_compressed_texture_s3tc"),s!==null){if(n===Or)return s.COMPRESSED_RGB_S3TC_DXT1_EXT;if(n===Br)return s.COMPRESSED_RGBA_S3TC_DXT1_EXT;if(n===kr)return s.COMPRESSED_RGBA_S3TC_DXT3_EXT;if(n===zr)return s.COMPRESSED_RGBA_S3TC_DXT5_EXT}else return null;if(n===vo||n===yo||n===Mo||n===So)if(s=e.get("WEBGL_compressed_texture_pvrtc"),s!==null){if(n===vo)return s.COMPRESSED_RGB_PVRTC_4BPPV1_IMG;if(n===yo)return s.COMPRESSED_RGB_PVRTC_2BPPV1_IMG;if(n===Mo)return s.COMPRESSED_RGBA_PVRTC_4BPPV1_IMG;if(n===So)return s.COMPRESSED_RGBA_PVRTC_2BPPV1_IMG}else return null;if(n===bo||n===wo||n===To||n===Eo||n===Ao||n===Ro||n===Co)if(s=e.get("WEBGL_compressed_texture_etc"),s!==null){if(n===bo||n===wo)return a===Je?s.COMPRESSED_SRGB8_ETC2:s.COMPRESSED_RGB8_ETC2;if(n===To)return a===Je?s.COMPRESSED_SRGB8_ALPHA8_ETC2_EAC:s.COMPRESSED_RGBA8_ETC2_EAC;if(n===Eo)return s.COMPRESSED_R11_EAC;if(n===Ao)return s.COMPRESSED_SIGNED_R11_EAC;if(n===Ro)return s.COMPRESSED_RG11_EAC;if(n===Co)return s.COMPRESSED_SIGNED_RG11_EAC}else return null;if(n===Po||n===Io||n===Lo||n===Do||n===No||n===Fo||n===Uo||n===Oo||n===Bo||n===ko||n===zo||n===Go||n===Vo||n===Ho)if(s=e.get("WEBGL_compressed_texture_astc"),s!==null){if(n===Po)return a===Je?s.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR:s.COMPRESSED_RGBA_ASTC_4x4_KHR;if(n===Io)return a===Je?s.COMPRESSED_SRGB8_ALPHA8_ASTC_5x4_KHR:s.COMPRESSED_RGBA_ASTC_5x4_KHR;if(n===Lo)return a===Je?s.COMPRESSED_SRGB8_ALPHA8_ASTC_5x5_KHR:s.COMPRESSED_RGBA_ASTC_5x5_KHR;if(n===Do)return a===Je?s.COMPRESSED_SRGB8_ALPHA8_ASTC_6x5_KHR:s.COMPRESSED_RGBA_ASTC_6x5_KHR;if(n===No)return a===Je?s.COMPRESSED_SRGB8_ALPHA8_ASTC_6x6_KHR:s.COMPRESSED_RGBA_ASTC_6x6_KHR;if(n===Fo)return a===Je?s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x5_KHR:s.COMPRESSED_RGBA_ASTC_8x5_KHR;if(n===Uo)return a===Je?s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x6_KHR:s.COMPRESSED_RGBA_ASTC_8x6_KHR;if(n===Oo)return a===Je?s.COMPRESSED_SRGB8_ALPHA8_ASTC_8x8_KHR:s.COMPRESSED_RGBA_ASTC_8x8_KHR;if(n===Bo)return a===Je?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x5_KHR:s.COMPRESSED_RGBA_ASTC_10x5_KHR;if(n===ko)return a===Je?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x6_KHR:s.COMPRESSED_RGBA_ASTC_10x6_KHR;if(n===zo)return a===Je?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x8_KHR:s.COMPRESSED_RGBA_ASTC_10x8_KHR;if(n===Go)return a===Je?s.COMPRESSED_SRGB8_ALPHA8_ASTC_10x10_KHR:s.COMPRESSED_RGBA_ASTC_10x10_KHR;if(n===Vo)return a===Je?s.COMPRESSED_SRGB8_ALPHA8_ASTC_12x10_KHR:s.COMPRESSED_RGBA_ASTC_12x10_KHR;if(n===Ho)return a===Je?s.COMPRESSED_SRGB8_ALPHA8_ASTC_12x12_KHR:s.COMPRESSED_RGBA_ASTC_12x12_KHR}else return null;if(n===Wo||n===Xo||n===qo)if(s=e.get("EXT_texture_compression_bptc"),s!==null){if(n===Wo)return a===Je?s.COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT:s.COMPRESSED_RGBA_BPTC_UNORM_EXT;if(n===Xo)return s.COMPRESSED_RGB_BPTC_SIGNED_FLOAT_EXT;if(n===qo)return s.COMPRESSED_RGB_BPTC_UNSIGNED_FLOAT_EXT}else return null;if(n===Yo||n===$o||n===Ko||n===jo)if(s=e.get("EXT_texture_compression_rgtc"),s!==null){if(n===Yo)return s.COMPRESSED_RED_RGTC1_EXT;if(n===$o)return s.COMPRESSED_SIGNED_RED_RGTC1_EXT;if(n===Ko)return s.COMPRESSED_RED_GREEN_RGTC2_EXT;if(n===jo)return s.COMPRESSED_SIGNED_RED_GREEN_RGTC2_EXT}else return null;return n===Hs?r.UNSIGNED_INT_24_8:r[n]!==void 0?r[n]:null}return{convert:t}}const dx=`
void main() {

	gl_Position = vec4( position, 1.0 );

}`,fx=`
uniform sampler2DArray depthColor;
uniform float depthWidth;
uniform float depthHeight;

void main() {

	vec2 coord = vec2( gl_FragCoord.x / depthWidth, gl_FragCoord.y / depthHeight );

	if ( coord.x >= 1.0 ) {

		gl_FragDepth = texture( depthColor, vec3( coord.x - 1.0, coord.y, 1 ) ).r;

	} else {

		gl_FragDepth = texture( depthColor, vec3( coord.x, coord.y, 0 ) ).r;

	}

}`;class px{constructor(){this.texture=null,this.mesh=null,this.depthNear=0,this.depthFar=0}init(e,t){if(this.texture===null){const n=new Ru(e.texture);(e.depthNear!==t.depthNear||e.depthFar!==t.depthFar)&&(this.depthNear=e.depthNear,this.depthFar=e.depthFar),this.texture=n}}getMesh(e){if(this.texture!==null&&this.mesh===null){const t=e.cameras[0].viewport,n=new Rt({vertexShader:dx,fragmentShader:fx,uniforms:{depthColor:{value:this.texture},depthWidth:{value:t.z},depthHeight:{value:t.w}}});this.mesh=new lt(new Yn(20,20),n)}return this.mesh}reset(){this.texture=null,this.mesh=null}getDepthTexture(){return this.texture}}class mx extends us{constructor(e,t){super();const n=this;let i=null,s=1,a=null,l="local-floor",c=1,u=null,f=null,o=null,h=null,d=null,p=null;const _=typeof XRWebGLBinding<"u",g=new px,m={},x=t.getContextAttributes();let M=null,S=null;const E=[],T=[],P=new Ee;let v=null;const b=new Ht;b.viewport=new gt;const U=new Ht;U.viewport=new gt;const C=[b,U],D=new gp;let O=null,B=null;this.cameraAutoUpdate=!0,this.enabled=!1,this.isPresenting=!1,this.getController=function($){let ne=E[$];return ne===void 0&&(ne=new ga,E[$]=ne),ne.getTargetRaySpace()},this.getControllerGrip=function($){let ne=E[$];return ne===void 0&&(ne=new ga,E[$]=ne),ne.getGripSpace()},this.getHand=function($){let ne=E[$];return ne===void 0&&(ne=new ga,E[$]=ne),ne.getHandSpace()};function G($){const ne=T.indexOf($.inputSource);if(ne===-1)return;const re=E[ne];re!==void 0&&(re.update($.inputSource,$.frame,u||a),re.dispatchEvent({type:$.type,data:$.inputSource}))}function k(){i.removeEventListener("select",G),i.removeEventListener("selectstart",G),i.removeEventListener("selectend",G),i.removeEventListener("squeeze",G),i.removeEventListener("squeezestart",G),i.removeEventListener("squeezeend",G),i.removeEventListener("end",k),i.removeEventListener("inputsourceschange",V);for(let $=0;$<E.length;$++){const ne=T[$];ne!==null&&(T[$]=null,E[$].disconnect(ne))}O=null,B=null,g.reset();for(const $ in m)delete m[$];e.setRenderTarget(M),d=null,h=null,o=null,i=null,S=null,Ze.stop(),n.isPresenting=!1,e.setPixelRatio(v),e.setSize(P.width,P.height,!1),n.dispatchEvent({type:"sessionend"})}this.setFramebufferScaleFactor=function($){s=$,n.isPresenting===!0&&we("WebXRManager: Cannot change framebuffer scale while presenting.")},this.setReferenceSpaceType=function($){l=$,n.isPresenting===!0&&we("WebXRManager: Cannot change reference space type while presenting.")},this.getReferenceSpace=function(){return u||a},this.setReferenceSpace=function($){u=$},this.getBaseLayer=function(){return h!==null?h:d},this.getBinding=function(){return o===null&&_&&(o=new XRWebGLBinding(i,t)),o},this.getFrame=function(){return p},this.getSession=function(){return i},this.setSession=async function($){if(i=$,i!==null){if(M=e.getRenderTarget(),i.addEventListener("select",G),i.addEventListener("selectstart",G),i.addEventListener("selectend",G),i.addEventListener("squeeze",G),i.addEventListener("squeezestart",G),i.addEventListener("squeezeend",G),i.addEventListener("end",k),i.addEventListener("inputsourceschange",V),x.xrCompatible!==!0&&await t.makeXRCompatible(),v=e.getPixelRatio(),e.getSize(P),_&&"createProjectionLayer"in XRWebGLBinding.prototype){let re=null,Ue=null,Re=null;x.depth&&(Re=x.stencil?t.DEPTH24_STENCIL8:t.DEPTH_COMPONENT24,re=x.stencil?Si:Xn,Ue=x.stencil?Hs:Pn);const Ie={colorFormat:t.RGBA8,depthFormat:Re,scaleFactor:s};o=this.getBinding(),h=o.createProjectionLayer(Ie),i.updateRenderState({layers:[h]}),e.setPixelRatio(1),e.setSize(h.textureWidth,h.textureHeight,!1),S=new Kt(h.textureWidth,h.textureHeight,{format:Jt,type:Yt,depthTexture:new Ks(h.textureWidth,h.textureHeight,Ue,void 0,void 0,void 0,void 0,void 0,void 0,re),stencilBuffer:x.stencil,colorSpace:e.outputColorSpace,samples:x.antialias?4:0,resolveDepthBuffer:h.ignoreDepthValues===!1,resolveStencilBuffer:h.ignoreDepthValues===!1})}else{const re={antialias:x.antialias,alpha:!0,depth:x.depth,stencil:x.stencil,framebufferScaleFactor:s};d=new XRWebGLLayer(i,t,re),i.updateRenderState({baseLayer:d}),e.setPixelRatio(1),e.setSize(d.framebufferWidth,d.framebufferHeight,!1),S=new Kt(d.framebufferWidth,d.framebufferHeight,{format:Jt,type:Yt,colorSpace:e.outputColorSpace,stencilBuffer:x.stencil,resolveDepthBuffer:d.ignoreDepthValues===!1,resolveStencilBuffer:d.ignoreDepthValues===!1})}S.isXRRenderTarget=!0,this.setFoveation(c),u=null,a=await i.requestReferenceSpace(l),Ze.setContext(i),Ze.start(),n.isPresenting=!0,n.dispatchEvent({type:"sessionstart"})}},this.getEnvironmentBlendMode=function(){if(i!==null)return i.environmentBlendMode},this.getDepthTexture=function(){return g.getDepthTexture()};function V($){for(let ne=0;ne<$.removed.length;ne++){const re=$.removed[ne],Ue=T.indexOf(re);Ue>=0&&(T[Ue]=null,E[Ue].disconnect(re))}for(let ne=0;ne<$.added.length;ne++){const re=$.added[ne];let Ue=T.indexOf(re);if(Ue===-1){for(let Ie=0;Ie<E.length;Ie++)if(Ie>=T.length){T.push(re),Ue=Ie;break}else if(T[Ie]===null){T[Ie]=re,Ue=Ie;break}if(Ue===-1)break}const Re=E[Ue];Re&&Re.connect(re)}}const Z=new R,j=new R;function ae($,ne,re){Z.setFromMatrixPosition(ne.matrixWorld),j.setFromMatrixPosition(re.matrixWorld);const Ue=Z.distanceTo(j),Re=ne.projectionMatrix.elements,Ie=re.projectionMatrix.elements,Lt=Re[14]/(Re[10]-1),Ye=Re[14]/(Re[10]+1),et=(Re[9]+1)/Re[5],ct=(Re[9]-1)/Re[5],ke=(Re[8]-1)/Re[0],Mt=(Ie[8]+1)/Ie[0],I=Lt*ke,wt=Lt*Mt,Qe=Ue/(-ke+Mt),dt=Qe*-ke;if(ne.matrixWorld.decompose($.position,$.quaternion,$.scale),$.translateX(dt),$.translateZ(Qe),$.matrixWorld.compose($.position,$.quaternion,$.scale),$.matrixWorldInverse.copy($.matrixWorld).invert(),Re[10]===-1)$.projectionMatrix.copy(ne.projectionMatrix),$.projectionMatrixInverse.copy(ne.projectionMatrixInverse);else{const Me=Lt+Qe,A=Ye+Qe,y=I-dt,N=wt+(Ue-dt),Y=et*Ye/A*Me,K=ct*Ye/A*Me;$.projectionMatrix.makePerspective(y,N,Y,K,Me,A),$.projectionMatrixInverse.copy($.projectionMatrix).invert()}}function ce($,ne){ne===null?$.matrixWorld.copy($.matrix):$.matrixWorld.multiplyMatrices(ne.matrixWorld,$.matrix),$.matrixWorldInverse.copy($.matrixWorld).invert()}this.updateCamera=function($){if(i===null)return;let ne=$.near,re=$.far;g.texture!==null&&(g.depthNear>0&&(ne=g.depthNear),g.depthFar>0&&(re=g.depthFar)),D.near=U.near=b.near=ne,D.far=U.far=b.far=re,(O!==D.near||B!==D.far)&&(i.updateRenderState({depthNear:D.near,depthFar:D.far}),O=D.near,B=D.far),D.layers.mask=$.layers.mask|6,b.layers.mask=D.layers.mask&-5,U.layers.mask=D.layers.mask&-3;const Ue=$.parent,Re=D.cameras;ce(D,Ue);for(let Ie=0;Ie<Re.length;Ie++)ce(Re[Ie],Ue);Re.length===2?ae(D,b,U):D.projectionMatrix.copy(b.projectionMatrix),de($,D,Ue)};function de($,ne,re){re===null?$.matrix.copy(ne.matrixWorld):($.matrix.copy(re.matrixWorld),$.matrix.invert(),$.matrix.multiply(ne.matrixWorld)),$.matrix.decompose($.position,$.quaternion,$.scale),$.updateMatrixWorld(!0),$.projectionMatrix.copy(ne.projectionMatrix),$.projectionMatrixInverse.copy(ne.projectionMatrixInverse),$.isPerspectiveCamera&&($.fov=ss*2*Math.atan(1/$.projectionMatrix.elements[5]),$.zoom=1)}this.getCamera=function(){return D},this.getFoveation=function(){if(!(h===null&&d===null))return c},this.setFoveation=function($){c=$,h!==null&&(h.fixedFoveation=$),d!==null&&d.fixedFoveation!==void 0&&(d.fixedFoveation=$)},this.hasDepthSensing=function(){return g.texture!==null},this.getDepthSensingMesh=function(){return g.getMesh(D)},this.getCameraTexture=function($){return m[$]};let Ne=null;function qe($,ne){if(f=ne.getViewerPose(u||a),p=ne,f!==null){const re=f.views;d!==null&&(e.setRenderTargetFramebuffer(S,d.framebuffer),e.setRenderTarget(S));let Ue=!1;re.length!==D.cameras.length&&(D.cameras.length=0,Ue=!0);for(let Ye=0;Ye<re.length;Ye++){const et=re[Ye];let ct=null;if(d!==null)ct=d.getViewport(et);else{const Mt=o.getViewSubImage(h,et);ct=Mt.viewport,Ye===0&&(e.setRenderTargetTextures(S,Mt.colorTexture,Mt.depthStencilTexture),e.setRenderTarget(S))}let ke=C[Ye];ke===void 0&&(ke=new Ht,ke.layers.enable(Ye),ke.viewport=new gt,C[Ye]=ke),ke.matrix.fromArray(et.transform.matrix),ke.matrix.decompose(ke.position,ke.quaternion,ke.scale),ke.projectionMatrix.fromArray(et.projectionMatrix),ke.projectionMatrixInverse.copy(ke.projectionMatrix).invert(),ke.viewport.set(ct.x,ct.y,ct.width,ct.height),Ye===0&&(D.matrix.copy(ke.matrix),D.matrix.decompose(D.position,D.quaternion,D.scale)),Ue===!0&&D.cameras.push(ke)}const Re=i.enabledFeatures;if(Re&&Re.includes("depth-sensing")&&i.depthUsage=="gpu-optimized"&&_){o=n.getBinding();const Ye=o.getDepthInformation(re[0]);Ye&&Ye.isValid&&Ye.texture&&g.init(Ye,i.renderState)}if(Re&&Re.includes("camera-access")&&_){e.state.unbindTexture(),o=n.getBinding();for(let Ye=0;Ye<re.length;Ye++){const et=re[Ye].camera;if(et){let ct=m[et];ct||(ct=new Ru,m[et]=ct);const ke=o.getCameraImage(et);ct.sourceTexture=ke}}}}for(let re=0;re<E.length;re++){const Ue=T[re],Re=E[re];Ue!==null&&Re!==void 0&&Re.update(Ue,ne,u||a)}Ne&&Ne($,ne),ne.detectedPlanes&&n.dispatchEvent({type:"planesdetected",data:ne}),p=null}const Ze=new Ou;Ze.setAnimationLoop(qe),this.setAnimationLoop=function($){Ne=$},this.dispose=function(){}}}const gi=new qt,gx=new De;function _x(r,e){function t(g,m){g.matrixAutoUpdate===!0&&g.updateMatrix(),m.value.copy(g.matrix)}function n(g,m){m.color.getRGB(g.fogColor.value,Cu(r)),m.isFog?(g.fogNear.value=m.near,g.fogFar.value=m.far):m.isFogExp2&&(g.fogDensity.value=m.density)}function i(g,m,x,M,S){m.isMeshBasicMaterial?s(g,m):m.isMeshLambertMaterial?(s(g,m),m.envMap&&(g.envMapIntensity.value=m.envMapIntensity)):m.isMeshToonMaterial?(s(g,m),o(g,m)):m.isMeshPhongMaterial?(s(g,m),f(g,m),m.envMap&&(g.envMapIntensity.value=m.envMapIntensity)):m.isMeshStandardMaterial?(s(g,m),h(g,m),m.isMeshPhysicalMaterial&&d(g,m,S)):m.isMeshMatcapMaterial?(s(g,m),p(g,m)):m.isMeshDepthMaterial?s(g,m):m.isMeshDistanceMaterial?(s(g,m),_(g,m)):m.isMeshNormalMaterial?s(g,m):m.isLineBasicMaterial?(a(g,m),m.isLineDashedMaterial&&l(g,m)):m.isPointsMaterial?c(g,m,x,M):m.isSpriteMaterial?u(g,m):m.isShadowMaterial?(g.color.value.copy(m.color),g.opacity.value=m.opacity):m.isShaderMaterial&&(m.uniformsNeedUpdate=!1)}function s(g,m){g.opacity.value=m.opacity,m.color&&g.diffuse.value.copy(m.color),m.emissive&&g.emissive.value.copy(m.emissive).multiplyScalar(m.emissiveIntensity),m.map&&(g.map.value=m.map,t(m.map,g.mapTransform)),m.alphaMap&&(g.alphaMap.value=m.alphaMap,t(m.alphaMap,g.alphaMapTransform)),m.bumpMap&&(g.bumpMap.value=m.bumpMap,t(m.bumpMap,g.bumpMapTransform),g.bumpScale.value=m.bumpScale,m.side===Wt&&(g.bumpScale.value*=-1)),m.normalMap&&(g.normalMap.value=m.normalMap,t(m.normalMap,g.normalMapTransform),g.normalScale.value.copy(m.normalScale),m.side===Wt&&g.normalScale.value.negate()),m.displacementMap&&(g.displacementMap.value=m.displacementMap,t(m.displacementMap,g.displacementMapTransform),g.displacementScale.value=m.displacementScale,g.displacementBias.value=m.displacementBias),m.emissiveMap&&(g.emissiveMap.value=m.emissiveMap,t(m.emissiveMap,g.emissiveMapTransform)),m.specularMap&&(g.specularMap.value=m.specularMap,t(m.specularMap,g.specularMapTransform)),m.alphaTest>0&&(g.alphaTest.value=m.alphaTest);const x=e.get(m),M=x.envMap,S=x.envMapRotation;M&&(g.envMap.value=M,gi.copy(S),gi.x*=-1,gi.y*=-1,gi.z*=-1,M.isCubeTexture&&M.isRenderTargetTexture===!1&&(gi.y*=-1,gi.z*=-1),g.envMapRotation.value.setFromMatrix4(gx.makeRotationFromEuler(gi)),g.flipEnvMap.value=M.isCubeTexture&&M.isRenderTargetTexture===!1?-1:1,g.reflectivity.value=m.reflectivity,g.ior.value=m.ior,g.refractionRatio.value=m.refractionRatio),m.lightMap&&(g.lightMap.value=m.lightMap,g.lightMapIntensity.value=m.lightMapIntensity,t(m.lightMap,g.lightMapTransform)),m.aoMap&&(g.aoMap.value=m.aoMap,g.aoMapIntensity.value=m.aoMapIntensity,t(m.aoMap,g.aoMapTransform))}function a(g,m){g.diffuse.value.copy(m.color),g.opacity.value=m.opacity,m.map&&(g.map.value=m.map,t(m.map,g.mapTransform))}function l(g,m){g.dashSize.value=m.dashSize,g.totalSize.value=m.dashSize+m.gapSize,g.scale.value=m.scale}function c(g,m,x,M){g.diffuse.value.copy(m.color),g.opacity.value=m.opacity,g.size.value=m.size*x,g.scale.value=M*.5,m.map&&(g.map.value=m.map,t(m.map,g.uvTransform)),m.alphaMap&&(g.alphaMap.value=m.alphaMap,t(m.alphaMap,g.alphaMapTransform)),m.alphaTest>0&&(g.alphaTest.value=m.alphaTest)}function u(g,m){g.diffuse.value.copy(m.color),g.opacity.value=m.opacity,g.rotation.value=m.rotation,m.map&&(g.map.value=m.map,t(m.map,g.mapTransform)),m.alphaMap&&(g.alphaMap.value=m.alphaMap,t(m.alphaMap,g.alphaMapTransform)),m.alphaTest>0&&(g.alphaTest.value=m.alphaTest)}function f(g,m){g.specular.value.copy(m.specular),g.shininess.value=Math.max(m.shininess,1e-4)}function o(g,m){m.gradientMap&&(g.gradientMap.value=m.gradientMap)}function h(g,m){g.metalness.value=m.metalness,m.metalnessMap&&(g.metalnessMap.value=m.metalnessMap,t(m.metalnessMap,g.metalnessMapTransform)),g.roughness.value=m.roughness,m.roughnessMap&&(g.roughnessMap.value=m.roughnessMap,t(m.roughnessMap,g.roughnessMapTransform)),m.envMap&&(g.envMapIntensity.value=m.envMapIntensity)}function d(g,m,x){g.ior.value=m.ior,m.sheen>0&&(g.sheenColor.value.copy(m.sheenColor).multiplyScalar(m.sheen),g.sheenRoughness.value=m.sheenRoughness,m.sheenColorMap&&(g.sheenColorMap.value=m.sheenColorMap,t(m.sheenColorMap,g.sheenColorMapTransform)),m.sheenRoughnessMap&&(g.sheenRoughnessMap.value=m.sheenRoughnessMap,t(m.sheenRoughnessMap,g.sheenRoughnessMapTransform))),m.clearcoat>0&&(g.clearcoat.value=m.clearcoat,g.clearcoatRoughness.value=m.clearcoatRoughness,m.clearcoatMap&&(g.clearcoatMap.value=m.clearcoatMap,t(m.clearcoatMap,g.clearcoatMapTransform)),m.clearcoatRoughnessMap&&(g.clearcoatRoughnessMap.value=m.clearcoatRoughnessMap,t(m.clearcoatRoughnessMap,g.clearcoatRoughnessMapTransform)),m.clearcoatNormalMap&&(g.clearcoatNormalMap.value=m.clearcoatNormalMap,t(m.clearcoatNormalMap,g.clearcoatNormalMapTransform),g.clearcoatNormalScale.value.copy(m.clearcoatNormalScale),m.side===Wt&&g.clearcoatNormalScale.value.negate())),m.dispersion>0&&(g.dispersion.value=m.dispersion),m.iridescence>0&&(g.iridescence.value=m.iridescence,g.iridescenceIOR.value=m.iridescenceIOR,g.iridescenceThicknessMinimum.value=m.iridescenceThicknessRange[0],g.iridescenceThicknessMaximum.value=m.iridescenceThicknessRange[1],m.iridescenceMap&&(g.iridescenceMap.value=m.iridescenceMap,t(m.iridescenceMap,g.iridescenceMapTransform)),m.iridescenceThicknessMap&&(g.iridescenceThicknessMap.value=m.iridescenceThicknessMap,t(m.iridescenceThicknessMap,g.iridescenceThicknessMapTransform))),m.transmission>0&&(g.transmission.value=m.transmission,g.transmissionSamplerMap.value=x.texture,g.transmissionSamplerSize.value.set(x.width,x.height),m.transmissionMap&&(g.transmissionMap.value=m.transmissionMap,t(m.transmissionMap,g.transmissionMapTransform)),g.thickness.value=m.thickness,m.thicknessMap&&(g.thicknessMap.value=m.thicknessMap,t(m.thicknessMap,g.thicknessMapTransform)),g.attenuationDistance.value=m.attenuationDistance,g.attenuationColor.value.copy(m.attenuationColor)),m.anisotropy>0&&(g.anisotropyVector.value.set(m.anisotropy*Math.cos(m.anisotropyRotation),m.anisotropy*Math.sin(m.anisotropyRotation)),m.anisotropyMap&&(g.anisotropyMap.value=m.anisotropyMap,t(m.anisotropyMap,g.anisotropyMapTransform))),g.specularIntensity.value=m.specularIntensity,g.specularColor.value.copy(m.specularColor),m.specularColorMap&&(g.specularColorMap.value=m.specularColorMap,t(m.specularColorMap,g.specularColorMapTransform)),m.specularIntensityMap&&(g.specularIntensityMap.value=m.specularIntensityMap,t(m.specularIntensityMap,g.specularIntensityMapTransform))}function p(g,m){m.matcap&&(g.matcap.value=m.matcap)}function _(g,m){const x=e.get(m).light;g.referencePosition.value.setFromMatrixPosition(x.matrixWorld),g.nearDistance.value=x.shadow.camera.near,g.farDistance.value=x.shadow.camera.far}return{refreshFogUniforms:n,refreshMaterialUniforms:i}}function xx(r,e,t,n){let i={},s={},a=[];const l=r.getParameter(r.MAX_UNIFORM_BUFFER_BINDINGS);function c(x,M){const S=M.program;n.uniformBlockBinding(x,S)}function u(x,M){let S=i[x.id];S===void 0&&(p(x),S=f(x),i[x.id]=S,x.addEventListener("dispose",g));const E=M.program;n.updateUBOMapping(x,E);const T=e.render.frame;s[x.id]!==T&&(h(x),s[x.id]=T)}function f(x){const M=o();x.__bindingPointIndex=M;const S=r.createBuffer(),E=x.__size,T=x.usage;return r.bindBuffer(r.UNIFORM_BUFFER,S),r.bufferData(r.UNIFORM_BUFFER,E,T),r.bindBuffer(r.UNIFORM_BUFFER,null),r.bindBufferBase(r.UNIFORM_BUFFER,M,S),S}function o(){for(let x=0;x<l;x++)if(a.indexOf(x)===-1)return a.push(x),x;return Pe("WebGLRenderer: Maximum number of simultaneously usable uniforms groups reached."),0}function h(x){const M=i[x.id],S=x.uniforms,E=x.__cache;r.bindBuffer(r.UNIFORM_BUFFER,M);for(let T=0,P=S.length;T<P;T++){const v=Array.isArray(S[T])?S[T]:[S[T]];for(let b=0,U=v.length;b<U;b++){const C=v[b];if(d(C,T,b,E)===!0){const D=C.__offset,O=Array.isArray(C.value)?C.value:[C.value];let B=0;for(let G=0;G<O.length;G++){const k=O[G],V=_(k);typeof k=="number"||typeof k=="boolean"?(C.__data[0]=k,r.bufferSubData(r.UNIFORM_BUFFER,D+B,C.__data)):k.isMatrix3?(C.__data[0]=k.elements[0],C.__data[1]=k.elements[1],C.__data[2]=k.elements[2],C.__data[3]=0,C.__data[4]=k.elements[3],C.__data[5]=k.elements[4],C.__data[6]=k.elements[5],C.__data[7]=0,C.__data[8]=k.elements[6],C.__data[9]=k.elements[7],C.__data[10]=k.elements[8],C.__data[11]=0):(k.toArray(C.__data,B),B+=V.storage/Float32Array.BYTES_PER_ELEMENT)}r.bufferSubData(r.UNIFORM_BUFFER,D,C.__data)}}}r.bindBuffer(r.UNIFORM_BUFFER,null)}function d(x,M,S,E){const T=x.value,P=M+"_"+S;if(E[P]===void 0)return typeof T=="number"||typeof T=="boolean"?E[P]=T:E[P]=T.clone(),!0;{const v=E[P];if(typeof T=="number"||typeof T=="boolean"){if(v!==T)return E[P]=T,!0}else if(v.equals(T)===!1)return v.copy(T),!0}return!1}function p(x){const M=x.uniforms;let S=0;const E=16;for(let P=0,v=M.length;P<v;P++){const b=Array.isArray(M[P])?M[P]:[M[P]];for(let U=0,C=b.length;U<C;U++){const D=b[U],O=Array.isArray(D.value)?D.value:[D.value];for(let B=0,G=O.length;B<G;B++){const k=O[B],V=_(k),Z=S%E,j=Z%V.boundary,ae=Z+j;S+=j,ae!==0&&E-ae<V.storage&&(S+=E-ae),D.__data=new Float32Array(V.storage/Float32Array.BYTES_PER_ELEMENT),D.__offset=S,S+=V.storage}}}const T=S%E;return T>0&&(S+=E-T),x.__size=S,x.__cache={},this}function _(x){const M={boundary:0,storage:0};return typeof x=="number"||typeof x=="boolean"?(M.boundary=4,M.storage=4):x.isVector2?(M.boundary=8,M.storage=8):x.isVector3||x.isColor?(M.boundary=16,M.storage=12):x.isVector4?(M.boundary=16,M.storage=16):x.isMatrix3?(M.boundary=48,M.storage=48):x.isMatrix4?(M.boundary=64,M.storage=64):x.isTexture?we("WebGLRenderer: Texture samplers can not be part of an uniforms group."):we("WebGLRenderer: Unsupported uniform value type.",x),M}function g(x){const M=x.target;M.removeEventListener("dispose",g);const S=a.indexOf(M.__bindingPointIndex);a.splice(S,1),r.deleteBuffer(i[M.id]),delete i[M.id],delete s[M.id]}function m(){for(const x in i)r.deleteBuffer(i[x]);a=[],i={},s={}}return{bind:c,update:u,dispose:m}}const vx=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]);let Mn=null;function yx(){return Mn===null&&(Mn=new $s(vx,16,16,is,$t),Mn.name="DFG_LUT",Mn.minFilter=_t,Mn.magFilter=_t,Mn.wrapS=Tn,Mn.wrapT=Tn,Mn.generateMipmaps=!1,Mn.needsUpdate=!0),Mn}class Mx{constructor(e={}){const{canvas:t=Xd(),context:n=null,depth:i=!0,stencil:s=!1,alpha:a=!1,antialias:l=!1,premultipliedAlpha:c=!0,preserveDrawingBuffer:u=!1,powerPreference:f="default",failIfMajorPerformanceCaveat:o=!1,reversedDepthBuffer:h=!1,outputBufferType:d=Yt}=e;this.isWebGLRenderer=!0;let p;if(n!==null){if(typeof WebGLRenderingContext<"u"&&n instanceof WebGLRenderingContext)throw new Error("THREE.WebGLRenderer: WebGL 1 is not supported since r163.");p=n.getContextAttributes().alpha}else p=a;const _=d,g=new Set([wl,bl,Sl]),m=new Set([Yt,Pn,Vs,Hs,yl,Ml]),x=new Uint32Array(4),M=new Int32Array(4);let S=null,E=null;const T=[],P=[];let v=null;this.domElement=t,this.debug={checkShaderErrors:!0,onShaderError:null},this.autoClear=!0,this.autoClearColor=!0,this.autoClearDepth=!0,this.autoClearStencil=!0,this.sortObjects=!0,this.clippingPlanes=[],this.localClippingEnabled=!1,this.toneMapping=Rn,this.toneMappingExposure=1,this.transmissionResolutionScale=1;const b=this;let U=!1;this._outputColorSpace=Et;let C=0,D=0,O=null,B=-1,G=null;const k=new gt,V=new gt;let Z=null;const j=new le(0);let ae=0,ce=t.width,de=t.height,Ne=1,qe=null,Ze=null;const $=new gt(0,0,ce,de),ne=new gt(0,0,ce,de);let re=!1;const Ue=new Dl;let Re=!1,Ie=!1;const Lt=new De,Ye=new R,et=new gt,ct={background:null,fog:null,environment:null,overrideMaterial:null,isScene:!0};let ke=!1;function Mt(){return O===null?Ne:1}let I=n;function wt(w,F){return t.getContext(w,F)}try{const w={alpha:!0,depth:i,stencil:s,antialias:l,premultipliedAlpha:c,preserveDrawingBuffer:u,powerPreference:f,failIfMajorPerformanceCaveat:o};if("setAttribute"in t&&t.setAttribute("data-engine",`three.js r${ul}`),t.addEventListener("webglcontextlost",xe,!1),t.addEventListener("webglcontextrestored",Le,!1),t.addEventListener("webglcontextcreationerror",ft,!1),I===null){const F="webgl2";if(I=wt(F,w),I===null)throw wt(F)?new Error("Error creating WebGL context with your selected attributes."):new Error("Error creating WebGL context.")}}catch(w){throw Pe("WebGLRenderer: "+w.message),w}let Qe,dt,Me,A,y,N,Y,K,q,ge,ie,Ae,Ce,Q,ee,_e,ve,fe,ze,L,se,te,me;function J(){Qe=new M0(I),Qe.init(),se=new ux(I,Qe),dt=new f0(I,Qe,e,se),Me=new cx(I,Qe),dt.reversedDepthBuffer&&h&&Me.buffers.depth.setReversed(!0),A=new w0(I),y=new K_,N=new hx(I,Qe,Me,y,dt,se,A),Y=new y0(b),K=new Cp(I),te=new u0(I,K),q=new S0(I,K,A,te),ge=new E0(I,q,K,te,A),fe=new T0(I,dt,N),ee=new p0(y),ie=new $_(b,Y,Qe,dt,te,ee),Ae=new _x(b,y),Ce=new Z_,Q=new ix(Qe),ve=new h0(b,Y,Me,ge,p,c),_e=new lx(b,ge,dt),me=new xx(I,A,dt,Me),ze=new d0(I,Qe,A),L=new b0(I,Qe,A),A.programs=ie.programs,b.capabilities=dt,b.extensions=Qe,b.properties=y,b.renderLists=Ce,b.shadowMap=_e,b.state=Me,b.info=A}J(),_!==Yt&&(v=new R0(_,t.width,t.height,i,s));const X=new mx(b,I);this.xr=X,this.getContext=function(){return I},this.getContextAttributes=function(){return I.getContextAttributes()},this.forceContextLoss=function(){const w=Qe.get("WEBGL_lose_context");w&&w.loseContext()},this.forceContextRestore=function(){const w=Qe.get("WEBGL_lose_context");w&&w.restoreContext()},this.getPixelRatio=function(){return Ne},this.setPixelRatio=function(w){w!==void 0&&(Ne=w,this.setSize(ce,de,!1))},this.getSize=function(w){return w.set(ce,de)},this.setSize=function(w,F,W=!0){if(X.isPresenting){we("WebGLRenderer: Can't change size while VR device is presenting.");return}ce=w,de=F,t.width=Math.floor(w*Ne),t.height=Math.floor(F*Ne),W===!0&&(t.style.width=w+"px",t.style.height=F+"px"),v!==null&&v.setSize(t.width,t.height),this.setViewport(0,0,w,F)},this.getDrawingBufferSize=function(w){return w.set(ce*Ne,de*Ne).floor()},this.setDrawingBufferSize=function(w,F,W){ce=w,de=F,Ne=W,t.width=Math.floor(w*W),t.height=Math.floor(F*W),this.setViewport(0,0,w,F)},this.setEffects=function(w){if(_===Yt){console.error("THREE.WebGLRenderer: setEffects() requires outputBufferType set to HalfFloatType or FloatType.");return}if(w){for(let F=0;F<w.length;F++)if(w[F].isOutputPass===!0){console.warn("THREE.WebGLRenderer: OutputPass is not needed in setEffects(). Tone mapping and color space conversion are applied automatically.");break}}v.setEffects(w||[])},this.getCurrentViewport=function(w){return w.copy(k)},this.getViewport=function(w){return w.copy($)},this.setViewport=function(w,F,W,H){w.isVector4?$.set(w.x,w.y,w.z,w.w):$.set(w,F,W,H),Me.viewport(k.copy($).multiplyScalar(Ne).round())},this.getScissor=function(w){return w.copy(ne)},this.setScissor=function(w,F,W,H){w.isVector4?ne.set(w.x,w.y,w.z,w.w):ne.set(w,F,W,H),Me.scissor(V.copy(ne).multiplyScalar(Ne).round())},this.getScissorTest=function(){return re},this.setScissorTest=function(w){Me.setScissorTest(re=w)},this.setOpaqueSort=function(w){qe=w},this.setTransparentSort=function(w){Ze=w},this.getClearColor=function(w){return w.copy(ve.getClearColor())},this.setClearColor=function(){ve.setClearColor(...arguments)},this.getClearAlpha=function(){return ve.getClearAlpha()},this.setClearAlpha=function(){ve.setClearAlpha(...arguments)},this.clear=function(w=!0,F=!0,W=!0){let H=0;if(w){let z=!1;if(O!==null){const he=O.texture.format;z=g.has(he)}if(z){const he=O.texture.type,pe=m.has(he),ue=ve.getClearColor(),ye=ve.getClearAlpha(),be=ue.r,Fe=ue.g,Ge=ue.b;pe?(x[0]=be,x[1]=Fe,x[2]=Ge,x[3]=ye,I.clearBufferuiv(I.COLOR,0,x)):(M[0]=be,M[1]=Fe,M[2]=Ge,M[3]=ye,I.clearBufferiv(I.COLOR,0,M))}else H|=I.COLOR_BUFFER_BIT}F&&(H|=I.DEPTH_BUFFER_BIT),W&&(H|=I.STENCIL_BUFFER_BIT,this.state.buffers.stencil.setMask(4294967295)),H!==0&&I.clear(H)},this.clearColor=function(){this.clear(!0,!1,!1)},this.clearDepth=function(){this.clear(!1,!0,!1)},this.clearStencil=function(){this.clear(!1,!1,!0)},this.dispose=function(){t.removeEventListener("webglcontextlost",xe,!1),t.removeEventListener("webglcontextrestored",Le,!1),t.removeEventListener("webglcontextcreationerror",ft,!1),ve.dispose(),Ce.dispose(),Q.dispose(),y.dispose(),Y.dispose(),ge.dispose(),te.dispose(),me.dispose(),ie.dispose(),X.dispose(),X.removeEventListener("sessionstart",jl),X.removeEventListener("sessionend",Zl),ci.stop()};function xe(w){w.preventDefault(),Yr("WebGLRenderer: Context Lost."),U=!0}function Le(){Yr("WebGLRenderer: Context Restored."),U=!1;const w=A.autoReset,F=_e.enabled,W=_e.autoUpdate,H=_e.needsUpdate,z=_e.type;J(),A.autoReset=w,_e.enabled=F,_e.autoUpdate=W,_e.needsUpdate=H,_e.type=z}function ft(w){Pe("WebGLRenderer: A WebGL context could not be created. Reason: ",w.statusMessage)}function tt(w){const F=w.target;F.removeEventListener("dispose",tt),Dn(F)}function Dn(w){Nn(w),y.remove(w)}function Nn(w){const F=y.get(w).programs;F!==void 0&&(F.forEach(function(W){ie.releaseProgram(W)}),w.isShaderMaterial&&ie.releaseShaderCache(w))}this.renderBufferDirect=function(w,F,W,H,z,he){F===null&&(F=ct);const pe=z.isMesh&&z.matrixWorld.determinant()<0,ue=ed(w,F,W,H,z);Me.setMaterial(H,pe);let ye=W.index,be=1;if(H.wireframe===!0){if(ye=q.getWireframeAttribute(W),ye===void 0)return;be=2}const Fe=W.drawRange,Ge=W.attributes.position;let Te=Fe.start*be,rt=(Fe.start+Fe.count)*be;he!==null&&(Te=Math.max(Te,he.start*be),rt=Math.min(rt,(he.start+he.count)*be)),ye!==null?(Te=Math.max(Te,0),rt=Math.min(rt,ye.count)):Ge!=null&&(Te=Math.max(Te,0),rt=Math.min(rt,Ge.count));const St=rt-Te;if(St<0||St===1/0)return;te.setup(z,H,ue,W,ye);let vt,at=ze;if(ye!==null&&(vt=K.get(ye),at=L,at.setIndex(vt)),z.isMesh)H.wireframe===!0?(Me.setLineWidth(H.wireframeLinewidth*Mt()),at.setMode(I.LINES)):at.setMode(I.TRIANGLES);else if(z.isLine){let Bt=H.linewidth;Bt===void 0&&(Bt=1),Me.setLineWidth(Bt*Mt()),z.isLineSegments?at.setMode(I.LINES):z.isLineLoop?at.setMode(I.LINE_LOOP):at.setMode(I.LINE_STRIP)}else z.isPoints?at.setMode(I.POINTS):z.isSprite&&at.setMode(I.TRIANGLES);if(z.isBatchedMesh)if(z._multiDrawInstances!==null)$r("WebGLRenderer: renderMultiDrawInstances has been deprecated and will be removed in r184. Append to renderMultiDraw arguments and use indirection."),at.renderMultiDrawInstances(z._multiDrawStarts,z._multiDrawCounts,z._multiDrawCount,z._multiDrawInstances);else if(Qe.get("WEBGL_multi_draw"))at.renderMultiDraw(z._multiDrawStarts,z._multiDrawCounts,z._multiDrawCount);else{const Bt=z._multiDrawStarts,Se=z._multiDrawCounts,jt=z._multiDrawCount,$e=ye?K.get(ye).bytesPerElement:1,ln=y.get(H).currentProgram.getUniforms();for(let vn=0;vn<jt;vn++)ln.setValue(I,"_gl_DrawID",vn),at.render(Bt[vn]/$e,Se[vn])}else if(z.isInstancedMesh)at.renderInstances(Te,St,z.count);else if(W.isInstancedBufferGeometry){const Bt=W._maxInstanceCount!==void 0?W._maxInstanceCount:1/0,Se=Math.min(W.instanceCount,Bt);at.renderInstances(Te,St,Se)}else at.render(Te,St)};function Kl(w,F,W){w.transparent===!0&&w.side===yt&&w.forceSinglePass===!1?(w.side=Wt,w.needsUpdate=!0,er(w,F,W),w.side=on,w.needsUpdate=!0,er(w,F,W),w.side=yt):er(w,F,W)}this.compile=function(w,F,W=null){W===null&&(W=w),E=Q.get(W),E.init(F),P.push(E),W.traverseVisible(function(z){z.isLight&&z.layers.test(F.layers)&&(E.pushLight(z),z.castShadow&&E.pushShadow(z))}),w!==W&&w.traverseVisible(function(z){z.isLight&&z.layers.test(F.layers)&&(E.pushLight(z),z.castShadow&&E.pushShadow(z))}),E.setupLights();const H=new Set;return w.traverse(function(z){if(!(z.isMesh||z.isPoints||z.isLine||z.isSprite))return;const he=z.material;if(he)if(Array.isArray(he))for(let pe=0;pe<he.length;pe++){const ue=he[pe];Kl(ue,W,z),H.add(ue)}else Kl(he,W,z),H.add(he)}),E=P.pop(),H},this.compileAsync=function(w,F,W=null){const H=this.compile(w,F,W);return new Promise(z=>{function he(){if(H.forEach(function(pe){y.get(pe).currentProgram.isReady()&&H.delete(pe)}),H.size===0){z(w);return}setTimeout(he,10)}Qe.get("KHR_parallel_shader_compile")!==null?he():setTimeout(he,10)})};let aa=null;function Ju(w){aa&&aa(w)}function jl(){ci.stop()}function Zl(){ci.start()}const ci=new Ou;ci.setAnimationLoop(Ju),typeof self<"u"&&ci.setContext(self),this.setAnimationLoop=function(w){aa=w,X.setAnimationLoop(w),w===null?ci.stop():ci.start()},X.addEventListener("sessionstart",jl),X.addEventListener("sessionend",Zl),this.render=function(w,F){if(F!==void 0&&F.isCamera!==!0){Pe("WebGLRenderer.render: camera is not an instance of THREE.Camera.");return}if(U===!0)return;const W=X.enabled===!0&&X.isPresenting===!0,H=v!==null&&(O===null||W)&&v.begin(b,O);if(w.matrixWorldAutoUpdate===!0&&w.updateMatrixWorld(),F.parent===null&&F.matrixWorldAutoUpdate===!0&&F.updateMatrixWorld(),X.enabled===!0&&X.isPresenting===!0&&(v===null||v.isCompositing()===!1)&&(X.cameraAutoUpdate===!0&&X.updateCamera(F),F=X.getCamera()),w.isScene===!0&&w.onBeforeRender(b,w,F,O),E=Q.get(w,P.length),E.init(F),P.push(E),Lt.multiplyMatrices(F.projectionMatrix,F.matrixWorldInverse),Ue.setFromProjectionMatrix(Lt,En,F.reversedDepth),Ie=this.localClippingEnabled,Re=ee.init(this.clippingPlanes,Ie),S=Ce.get(w,T.length),S.init(),T.push(S),X.enabled===!0&&X.isPresenting===!0){const pe=b.xr.getDepthSensingMesh();pe!==null&&oa(pe,F,-1/0,b.sortObjects)}oa(w,F,0,b.sortObjects),S.finish(),b.sortObjects===!0&&S.sort(qe,Ze),ke=X.enabled===!1||X.isPresenting===!1||X.hasDepthSensing()===!1,ke&&ve.addToRenderList(S,w),this.info.render.frame++,Re===!0&&ee.beginShadows();const z=E.state.shadowsArray;if(_e.render(z,w,F),Re===!0&&ee.endShadows(),this.info.autoReset===!0&&this.info.reset(),(H&&v.hasRenderPass())===!1){const pe=S.opaque,ue=S.transmissive;if(E.setupLights(),F.isArrayCamera){const ye=F.cameras;if(ue.length>0)for(let be=0,Fe=ye.length;be<Fe;be++){const Ge=ye[be];Jl(pe,ue,w,Ge)}ke&&ve.render(w);for(let be=0,Fe=ye.length;be<Fe;be++){const Ge=ye[be];Ql(S,w,Ge,Ge.viewport)}}else ue.length>0&&Jl(pe,ue,w,F),ke&&ve.render(w),Ql(S,w,F)}O!==null&&D===0&&(N.updateMultisampleRenderTarget(O),N.updateRenderTargetMipmap(O)),H&&v.end(b),w.isScene===!0&&w.onAfterRender(b,w,F),te.resetDefaultState(),B=-1,G=null,P.pop(),P.length>0?(E=P[P.length-1],Re===!0&&ee.setGlobalState(b.clippingPlanes,E.state.camera)):E=null,T.pop(),T.length>0?S=T[T.length-1]:S=null};function oa(w,F,W,H){if(w.visible===!1)return;if(w.layers.test(F.layers)){if(w.isGroup)W=w.renderOrder;else if(w.isLOD)w.autoUpdate===!0&&w.update(F);else if(w.isLight)E.pushLight(w),w.castShadow&&E.pushShadow(w);else if(w.isSprite){if(!w.frustumCulled||Ue.intersectsSprite(w)){H&&et.setFromMatrixPosition(w.matrixWorld).applyMatrix4(Lt);const pe=ge.update(w),ue=w.material;ue.visible&&S.push(w,pe,ue,W,et.z,null)}}else if((w.isMesh||w.isLine||w.isPoints)&&(!w.frustumCulled||Ue.intersectsObject(w))){const pe=ge.update(w),ue=w.material;if(H&&(w.boundingSphere!==void 0?(w.boundingSphere===null&&w.computeBoundingSphere(),et.copy(w.boundingSphere.center)):(pe.boundingSphere===null&&pe.computeBoundingSphere(),et.copy(pe.boundingSphere.center)),et.applyMatrix4(w.matrixWorld).applyMatrix4(Lt)),Array.isArray(ue)){const ye=pe.groups;for(let be=0,Fe=ye.length;be<Fe;be++){const Ge=ye[be],Te=ue[Ge.materialIndex];Te&&Te.visible&&S.push(w,pe,Te,W,et.z,Ge)}}else ue.visible&&S.push(w,pe,ue,W,et.z,null)}}const he=w.children;for(let pe=0,ue=he.length;pe<ue;pe++)oa(he[pe],F,W,H)}function Ql(w,F,W,H){const{opaque:z,transmissive:he,transparent:pe}=w;E.setupLightsView(W),Re===!0&&ee.setGlobalState(b.clippingPlanes,W),H&&Me.viewport(k.copy(H)),z.length>0&&Js(z,F,W),he.length>0&&Js(he,F,W),pe.length>0&&Js(pe,F,W),Me.buffers.depth.setTest(!0),Me.buffers.depth.setMask(!0),Me.buffers.color.setMask(!0),Me.setPolygonOffset(!1)}function Jl(w,F,W,H){if((W.isScene===!0?W.overrideMaterial:null)!==null)return;if(E.state.transmissionRenderTarget[H.id]===void 0){const Te=Qe.has("EXT_color_buffer_half_float")||Qe.has("EXT_color_buffer_float");E.state.transmissionRenderTarget[H.id]=new Kt(1,1,{generateMipmaps:!0,type:Te?$t:Yt,minFilter:Vn,samples:Math.max(4,dt.samples),stencilBuffer:s,resolveDepthBuffer:!1,resolveStencilBuffer:!1,colorSpace:We.workingColorSpace})}const he=E.state.transmissionRenderTarget[H.id],pe=H.viewport||k;he.setSize(pe.z*b.transmissionResolutionScale,pe.w*b.transmissionResolutionScale);const ue=b.getRenderTarget(),ye=b.getActiveCubeFace(),be=b.getActiveMipmapLevel();b.setRenderTarget(he),b.getClearColor(j),ae=b.getClearAlpha(),ae<1&&b.setClearColor(16777215,.5),b.clear(),ke&&ve.render(W);const Fe=b.toneMapping;b.toneMapping=Rn;const Ge=H.viewport;if(H.viewport!==void 0&&(H.viewport=void 0),E.setupLightsView(H),Re===!0&&ee.setGlobalState(b.clippingPlanes,H),Js(w,W,H),N.updateMultisampleRenderTarget(he),N.updateRenderTargetMipmap(he),Qe.has("WEBGL_multisampled_render_to_texture")===!1){let Te=!1;for(let rt=0,St=F.length;rt<St;rt++){const vt=F[rt],{object:at,geometry:Bt,material:Se,group:jt}=vt;if(Se.side===yt&&at.layers.test(H.layers)){const $e=Se.side;Se.side=Wt,Se.needsUpdate=!0,ec(at,W,H,Bt,Se,jt),Se.side=$e,Se.needsUpdate=!0,Te=!0}}Te===!0&&(N.updateMultisampleRenderTarget(he),N.updateRenderTargetMipmap(he))}b.setRenderTarget(ue,ye,be),b.setClearColor(j,ae),Ge!==void 0&&(H.viewport=Ge),b.toneMapping=Fe}function Js(w,F,W){const H=F.isScene===!0?F.overrideMaterial:null;for(let z=0,he=w.length;z<he;z++){const pe=w[z],{object:ue,geometry:ye,group:be}=pe;let Fe=pe.material;Fe.allowOverride===!0&&H!==null&&(Fe=H),ue.layers.test(W.layers)&&ec(ue,F,W,ye,Fe,be)}}function ec(w,F,W,H,z,he){w.onBeforeRender(b,F,W,H,z,he),w.modelViewMatrix.multiplyMatrices(W.matrixWorldInverse,w.matrixWorld),w.normalMatrix.getNormalMatrix(w.modelViewMatrix),z.onBeforeRender(b,F,W,H,w,he),z.transparent===!0&&z.side===yt&&z.forceSinglePass===!1?(z.side=Wt,z.needsUpdate=!0,b.renderBufferDirect(W,F,H,z,w,he),z.side=on,z.needsUpdate=!0,b.renderBufferDirect(W,F,H,z,w,he),z.side=yt):b.renderBufferDirect(W,F,H,z,w,he),w.onAfterRender(b,F,W,H,z,he)}function er(w,F,W){F.isScene!==!0&&(F=ct);const H=y.get(w),z=E.state.lights,he=E.state.shadowsArray,pe=z.state.version,ue=ie.getParameters(w,z.state,he,F,W),ye=ie.getProgramCacheKey(ue);let be=H.programs;H.environment=w.isMeshStandardMaterial||w.isMeshLambertMaterial||w.isMeshPhongMaterial?F.environment:null,H.fog=F.fog;const Fe=w.isMeshStandardMaterial||w.isMeshLambertMaterial&&!w.envMap||w.isMeshPhongMaterial&&!w.envMap;H.envMap=Y.get(w.envMap||H.environment,Fe),H.envMapRotation=H.environment!==null&&w.envMap===null?F.environmentRotation:w.envMapRotation,be===void 0&&(w.addEventListener("dispose",tt),be=new Map,H.programs=be);let Ge=be.get(ye);if(Ge!==void 0){if(H.currentProgram===Ge&&H.lightsStateVersion===pe)return nc(w,ue),Ge}else ue.uniforms=ie.getUniforms(w),w.onBeforeCompile(ue,b),Ge=ie.acquireProgram(ue,ye),be.set(ye,Ge),H.uniforms=ue.uniforms;const Te=H.uniforms;return(!w.isShaderMaterial&&!w.isRawShaderMaterial||w.clipping===!0)&&(Te.clippingPlanes=ee.uniform),nc(w,ue),H.needsLights=nd(w),H.lightsStateVersion=pe,H.needsLights&&(Te.ambientLightColor.value=z.state.ambient,Te.lightProbe.value=z.state.probe,Te.directionalLights.value=z.state.directional,Te.directionalLightShadows.value=z.state.directionalShadow,Te.spotLights.value=z.state.spot,Te.spotLightShadows.value=z.state.spotShadow,Te.rectAreaLights.value=z.state.rectArea,Te.ltc_1.value=z.state.rectAreaLTC1,Te.ltc_2.value=z.state.rectAreaLTC2,Te.pointLights.value=z.state.point,Te.pointLightShadows.value=z.state.pointShadow,Te.hemisphereLights.value=z.state.hemi,Te.directionalShadowMatrix.value=z.state.directionalShadowMatrix,Te.spotLightMatrix.value=z.state.spotLightMatrix,Te.spotLightMap.value=z.state.spotLightMap,Te.pointShadowMatrix.value=z.state.pointShadowMatrix),H.currentProgram=Ge,H.uniformsList=null,Ge}function tc(w){if(w.uniformsList===null){const F=w.currentProgram.getUniforms();w.uniformsList=Vr.seqWithValue(F.seq,w.uniforms)}return w.uniformsList}function nc(w,F){const W=y.get(w);W.outputColorSpace=F.outputColorSpace,W.batching=F.batching,W.batchingColor=F.batchingColor,W.instancing=F.instancing,W.instancingColor=F.instancingColor,W.instancingMorph=F.instancingMorph,W.skinning=F.skinning,W.morphTargets=F.morphTargets,W.morphNormals=F.morphNormals,W.morphColors=F.morphColors,W.morphTargetsCount=F.morphTargetsCount,W.numClippingPlanes=F.numClippingPlanes,W.numIntersection=F.numClipIntersection,W.vertexAlphas=F.vertexAlphas,W.vertexTangents=F.vertexTangents,W.toneMapping=F.toneMapping}function ed(w,F,W,H,z){F.isScene!==!0&&(F=ct),N.resetTextureUnits();const he=F.fog,pe=H.isMeshStandardMaterial||H.isMeshLambertMaterial||H.isMeshPhongMaterial?F.environment:null,ue=O===null?b.outputColorSpace:O.isXRRenderTarget===!0?O.texture.colorSpace:Xt,ye=H.isMeshStandardMaterial||H.isMeshLambertMaterial&&!H.envMap||H.isMeshPhongMaterial&&!H.envMap,be=Y.get(H.envMap||pe,ye),Fe=H.vertexColors===!0&&!!W.attributes.color&&W.attributes.color.itemSize===4,Ge=!!W.attributes.tangent&&(!!H.normalMap||H.anisotropy>0),Te=!!W.morphAttributes.position,rt=!!W.morphAttributes.normal,St=!!W.morphAttributes.color;let vt=Rn;H.toneMapped&&(O===null||O.isXRRenderTarget===!0)&&(vt=b.toneMapping);const at=W.morphAttributes.position||W.morphAttributes.normal||W.morphAttributes.color,Bt=at!==void 0?at.length:0,Se=y.get(H),jt=E.state.lights;if(Re===!0&&(Ie===!0||w!==G)){const Dt=w===G&&H.id===B;ee.setState(H,w,Dt)}let $e=!1;H.version===Se.__version?(Se.needsLights&&Se.lightsStateVersion!==jt.state.version||Se.outputColorSpace!==ue||z.isBatchedMesh&&Se.batching===!1||!z.isBatchedMesh&&Se.batching===!0||z.isBatchedMesh&&Se.batchingColor===!0&&z.colorTexture===null||z.isBatchedMesh&&Se.batchingColor===!1&&z.colorTexture!==null||z.isInstancedMesh&&Se.instancing===!1||!z.isInstancedMesh&&Se.instancing===!0||z.isSkinnedMesh&&Se.skinning===!1||!z.isSkinnedMesh&&Se.skinning===!0||z.isInstancedMesh&&Se.instancingColor===!0&&z.instanceColor===null||z.isInstancedMesh&&Se.instancingColor===!1&&z.instanceColor!==null||z.isInstancedMesh&&Se.instancingMorph===!0&&z.morphTexture===null||z.isInstancedMesh&&Se.instancingMorph===!1&&z.morphTexture!==null||Se.envMap!==be||H.fog===!0&&Se.fog!==he||Se.numClippingPlanes!==void 0&&(Se.numClippingPlanes!==ee.numPlanes||Se.numIntersection!==ee.numIntersection)||Se.vertexAlphas!==Fe||Se.vertexTangents!==Ge||Se.morphTargets!==Te||Se.morphNormals!==rt||Se.morphColors!==St||Se.toneMapping!==vt||Se.morphTargetsCount!==Bt)&&($e=!0):($e=!0,Se.__version=H.version);let ln=Se.currentProgram;$e===!0&&(ln=er(H,F,z));let vn=!1,hi=!1,wi=!1;const ht=ln.getUniforms(),Ut=Se.uniforms;if(Me.useProgram(ln.program)&&(vn=!0,hi=!0,wi=!0),H.id!==B&&(B=H.id,hi=!0),vn||G!==w){Me.buffers.depth.getReversed()&&w.reversedDepth!==!0&&(w._reversedDepth=!0,w.updateProjectionMatrix()),ht.setValue(I,"projectionMatrix",w.projectionMatrix),ht.setValue(I,"viewMatrix",w.matrixWorldInverse);const Kn=ht.map.cameraPosition;Kn!==void 0&&Kn.setValue(I,Ye.setFromMatrixPosition(w.matrixWorld)),dt.logarithmicDepthBuffer&&ht.setValue(I,"logDepthBufFC",2/(Math.log(w.far+1)/Math.LN2)),(H.isMeshPhongMaterial||H.isMeshToonMaterial||H.isMeshLambertMaterial||H.isMeshBasicMaterial||H.isMeshStandardMaterial||H.isShaderMaterial)&&ht.setValue(I,"isOrthographic",w.isOrthographicCamera===!0),G!==w&&(G=w,hi=!0,wi=!0)}if(Se.needsLights&&(jt.state.directionalShadowMap.length>0&&ht.setValue(I,"directionalShadowMap",jt.state.directionalShadowMap,N),jt.state.spotShadowMap.length>0&&ht.setValue(I,"spotShadowMap",jt.state.spotShadowMap,N),jt.state.pointShadowMap.length>0&&ht.setValue(I,"pointShadowMap",jt.state.pointShadowMap,N)),z.isSkinnedMesh){ht.setOptional(I,z,"bindMatrix"),ht.setOptional(I,z,"bindMatrixInverse");const Dt=z.skeleton;Dt&&(Dt.boneTexture===null&&Dt.computeBoneTexture(),ht.setValue(I,"boneTexture",Dt.boneTexture,N))}z.isBatchedMesh&&(ht.setOptional(I,z,"batchingTexture"),ht.setValue(I,"batchingTexture",z._matricesTexture,N),ht.setOptional(I,z,"batchingIdTexture"),ht.setValue(I,"batchingIdTexture",z._indirectTexture,N),ht.setOptional(I,z,"batchingColorTexture"),z._colorsTexture!==null&&ht.setValue(I,"batchingColorTexture",z._colorsTexture,N));const $n=W.morphAttributes;if(($n.position!==void 0||$n.normal!==void 0||$n.color!==void 0)&&fe.update(z,W,ln),(hi||Se.receiveShadow!==z.receiveShadow)&&(Se.receiveShadow=z.receiveShadow,ht.setValue(I,"receiveShadow",z.receiveShadow)),(H.isMeshStandardMaterial||H.isMeshLambertMaterial||H.isMeshPhongMaterial)&&H.envMap===null&&F.environment!==null&&(Ut.envMapIntensity.value=F.environmentIntensity),Ut.dfgLUT!==void 0&&(Ut.dfgLUT.value=yx()),hi&&(ht.setValue(I,"toneMappingExposure",b.toneMappingExposure),Se.needsLights&&td(Ut,wi),he&&H.fog===!0&&Ae.refreshFogUniforms(Ut,he),Ae.refreshMaterialUniforms(Ut,H,Ne,de,E.state.transmissionRenderTarget[w.id]),Vr.upload(I,tc(Se),Ut,N)),H.isShaderMaterial&&H.uniformsNeedUpdate===!0&&(Vr.upload(I,tc(Se),Ut,N),H.uniformsNeedUpdate=!1),H.isSpriteMaterial&&ht.setValue(I,"center",z.center),ht.setValue(I,"modelViewMatrix",z.modelViewMatrix),ht.setValue(I,"normalMatrix",z.normalMatrix),ht.setValue(I,"modelMatrix",z.matrixWorld),H.isShaderMaterial||H.isRawShaderMaterial){const Dt=H.uniformsGroups;for(let Kn=0,Ti=Dt.length;Kn<Ti;Kn++){const ic=Dt[Kn];me.update(ic,ln),me.bind(ic,ln)}}return ln}function td(w,F){w.ambientLightColor.needsUpdate=F,w.lightProbe.needsUpdate=F,w.directionalLights.needsUpdate=F,w.directionalLightShadows.needsUpdate=F,w.pointLights.needsUpdate=F,w.pointLightShadows.needsUpdate=F,w.spotLights.needsUpdate=F,w.spotLightShadows.needsUpdate=F,w.rectAreaLights.needsUpdate=F,w.hemisphereLights.needsUpdate=F}function nd(w){return w.isMeshLambertMaterial||w.isMeshToonMaterial||w.isMeshPhongMaterial||w.isMeshStandardMaterial||w.isShadowMaterial||w.isShaderMaterial&&w.lights===!0}this.getActiveCubeFace=function(){return C},this.getActiveMipmapLevel=function(){return D},this.getRenderTarget=function(){return O},this.setRenderTargetTextures=function(w,F,W){const H=y.get(w);H.__autoAllocateDepthBuffer=w.resolveDepthBuffer===!1,H.__autoAllocateDepthBuffer===!1&&(H.__useRenderToTexture=!1),y.get(w.texture).__webglTexture=F,y.get(w.depthTexture).__webglTexture=H.__autoAllocateDepthBuffer?void 0:W,H.__hasExternalTextures=!0},this.setRenderTargetFramebuffer=function(w,F){const W=y.get(w);W.__webglFramebuffer=F,W.__useDefaultFramebuffer=F===void 0};const id=I.createFramebuffer();this.setRenderTarget=function(w,F=0,W=0){O=w,C=F,D=W;let H=null,z=!1,he=!1;if(w){const ue=y.get(w);if(ue.__useDefaultFramebuffer!==void 0){Me.bindFramebuffer(I.FRAMEBUFFER,ue.__webglFramebuffer),k.copy(w.viewport),V.copy(w.scissor),Z=w.scissorTest,Me.viewport(k),Me.scissor(V),Me.setScissorTest(Z),B=-1;return}else if(ue.__webglFramebuffer===void 0)N.setupRenderTarget(w);else if(ue.__hasExternalTextures)N.rebindTextures(w,y.get(w.texture).__webglTexture,y.get(w.depthTexture).__webglTexture);else if(w.depthBuffer){const Fe=w.depthTexture;if(ue.__boundDepthTexture!==Fe){if(Fe!==null&&y.has(Fe)&&(w.width!==Fe.image.width||w.height!==Fe.image.height))throw new Error("WebGLRenderTarget: Attached DepthTexture is initialized to the incorrect size.");N.setupDepthRenderbuffer(w)}}const ye=w.texture;(ye.isData3DTexture||ye.isDataArrayTexture||ye.isCompressedArrayTexture)&&(he=!0);const be=y.get(w).__webglFramebuffer;w.isWebGLCubeRenderTarget?(Array.isArray(be[F])?H=be[F][W]:H=be[F],z=!0):w.samples>0&&N.useMultisampledRTT(w)===!1?H=y.get(w).__webglMultisampledFramebuffer:Array.isArray(be)?H=be[W]:H=be,k.copy(w.viewport),V.copy(w.scissor),Z=w.scissorTest}else k.copy($).multiplyScalar(Ne).floor(),V.copy(ne).multiplyScalar(Ne).floor(),Z=re;if(W!==0&&(H=id),Me.bindFramebuffer(I.FRAMEBUFFER,H)&&Me.drawBuffers(w,H),Me.viewport(k),Me.scissor(V),Me.setScissorTest(Z),z){const ue=y.get(w.texture);I.framebufferTexture2D(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_CUBE_MAP_POSITIVE_X+F,ue.__webglTexture,W)}else if(he){const ue=F;for(let ye=0;ye<w.textures.length;ye++){const be=y.get(w.textures[ye]);I.framebufferTextureLayer(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0+ye,be.__webglTexture,W,ue)}}else if(w!==null&&W!==0){const ue=y.get(w.texture);I.framebufferTexture2D(I.FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_2D,ue.__webglTexture,W)}B=-1},this.readRenderTargetPixels=function(w,F,W,H,z,he,pe,ue=0){if(!(w&&w.isWebGLRenderTarget)){Pe("WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");return}let ye=y.get(w).__webglFramebuffer;if(w.isWebGLCubeRenderTarget&&pe!==void 0&&(ye=ye[pe]),ye){Me.bindFramebuffer(I.FRAMEBUFFER,ye);try{const be=w.textures[ue],Fe=be.format,Ge=be.type;if(w.textures.length>1&&I.readBuffer(I.COLOR_ATTACHMENT0+ue),!dt.textureFormatReadable(Fe)){Pe("WebGLRenderer.readRenderTargetPixels: renderTarget is not in RGBA or implementation defined format.");return}if(!dt.textureTypeReadable(Ge)){Pe("WebGLRenderer.readRenderTargetPixels: renderTarget is not in UnsignedByteType or implementation defined type.");return}F>=0&&F<=w.width-H&&W>=0&&W<=w.height-z&&I.readPixels(F,W,H,z,se.convert(Fe),se.convert(Ge),he)}finally{const be=O!==null?y.get(O).__webglFramebuffer:null;Me.bindFramebuffer(I.FRAMEBUFFER,be)}}},this.readRenderTargetPixelsAsync=async function(w,F,W,H,z,he,pe,ue=0){if(!(w&&w.isWebGLRenderTarget))throw new Error("THREE.WebGLRenderer.readRenderTargetPixels: renderTarget is not THREE.WebGLRenderTarget.");let ye=y.get(w).__webglFramebuffer;if(w.isWebGLCubeRenderTarget&&pe!==void 0&&(ye=ye[pe]),ye)if(F>=0&&F<=w.width-H&&W>=0&&W<=w.height-z){Me.bindFramebuffer(I.FRAMEBUFFER,ye);const be=w.textures[ue],Fe=be.format,Ge=be.type;if(w.textures.length>1&&I.readBuffer(I.COLOR_ATTACHMENT0+ue),!dt.textureFormatReadable(Fe))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in RGBA or implementation defined format.");if(!dt.textureTypeReadable(Ge))throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: renderTarget is not in UnsignedByteType or implementation defined type.");const Te=I.createBuffer();I.bindBuffer(I.PIXEL_PACK_BUFFER,Te),I.bufferData(I.PIXEL_PACK_BUFFER,he.byteLength,I.STREAM_READ),I.readPixels(F,W,H,z,se.convert(Fe),se.convert(Ge),0);const rt=O!==null?y.get(O).__webglFramebuffer:null;Me.bindFramebuffer(I.FRAMEBUFFER,rt);const St=I.fenceSync(I.SYNC_GPU_COMMANDS_COMPLETE,0);return I.flush(),await qd(I,St,4),I.bindBuffer(I.PIXEL_PACK_BUFFER,Te),I.getBufferSubData(I.PIXEL_PACK_BUFFER,0,he),I.deleteBuffer(Te),I.deleteSync(St),he}else throw new Error("THREE.WebGLRenderer.readRenderTargetPixelsAsync: requested read bounds are out of range.")},this.copyFramebufferToTexture=function(w,F=null,W=0){const H=Math.pow(2,-W),z=Math.floor(w.image.width*H),he=Math.floor(w.image.height*H),pe=F!==null?F.x:0,ue=F!==null?F.y:0;N.setTexture2D(w,0),I.copyTexSubImage2D(I.TEXTURE_2D,W,0,0,pe,ue,z,he),Me.unbindTexture()};const sd=I.createFramebuffer(),rd=I.createFramebuffer();this.copyTextureToTexture=function(w,F,W=null,H=null,z=0,he=0){let pe,ue,ye,be,Fe,Ge,Te,rt,St;const vt=w.isCompressedTexture?w.mipmaps[he]:w.image;if(W!==null)pe=W.max.x-W.min.x,ue=W.max.y-W.min.y,ye=W.isBox3?W.max.z-W.min.z:1,be=W.min.x,Fe=W.min.y,Ge=W.isBox3?W.min.z:0;else{const Ut=Math.pow(2,-z);pe=Math.floor(vt.width*Ut),ue=Math.floor(vt.height*Ut),w.isDataArrayTexture?ye=vt.depth:w.isData3DTexture?ye=Math.floor(vt.depth*Ut):ye=1,be=0,Fe=0,Ge=0}H!==null?(Te=H.x,rt=H.y,St=H.z):(Te=0,rt=0,St=0);const at=se.convert(F.format),Bt=se.convert(F.type);let Se;F.isData3DTexture?(N.setTexture3D(F,0),Se=I.TEXTURE_3D):F.isDataArrayTexture||F.isCompressedArrayTexture?(N.setTexture2DArray(F,0),Se=I.TEXTURE_2D_ARRAY):(N.setTexture2D(F,0),Se=I.TEXTURE_2D),I.pixelStorei(I.UNPACK_FLIP_Y_WEBGL,F.flipY),I.pixelStorei(I.UNPACK_PREMULTIPLY_ALPHA_WEBGL,F.premultiplyAlpha),I.pixelStorei(I.UNPACK_ALIGNMENT,F.unpackAlignment);const jt=I.getParameter(I.UNPACK_ROW_LENGTH),$e=I.getParameter(I.UNPACK_IMAGE_HEIGHT),ln=I.getParameter(I.UNPACK_SKIP_PIXELS),vn=I.getParameter(I.UNPACK_SKIP_ROWS),hi=I.getParameter(I.UNPACK_SKIP_IMAGES);I.pixelStorei(I.UNPACK_ROW_LENGTH,vt.width),I.pixelStorei(I.UNPACK_IMAGE_HEIGHT,vt.height),I.pixelStorei(I.UNPACK_SKIP_PIXELS,be),I.pixelStorei(I.UNPACK_SKIP_ROWS,Fe),I.pixelStorei(I.UNPACK_SKIP_IMAGES,Ge);const wi=w.isDataArrayTexture||w.isData3DTexture,ht=F.isDataArrayTexture||F.isData3DTexture;if(w.isDepthTexture){const Ut=y.get(w),$n=y.get(F),Dt=y.get(Ut.__renderTarget),Kn=y.get($n.__renderTarget);Me.bindFramebuffer(I.READ_FRAMEBUFFER,Dt.__webglFramebuffer),Me.bindFramebuffer(I.DRAW_FRAMEBUFFER,Kn.__webglFramebuffer);for(let Ti=0;Ti<ye;Ti++)wi&&(I.framebufferTextureLayer(I.READ_FRAMEBUFFER,I.COLOR_ATTACHMENT0,y.get(w).__webglTexture,z,Ge+Ti),I.framebufferTextureLayer(I.DRAW_FRAMEBUFFER,I.COLOR_ATTACHMENT0,y.get(F).__webglTexture,he,St+Ti)),I.blitFramebuffer(be,Fe,pe,ue,Te,rt,pe,ue,I.DEPTH_BUFFER_BIT,I.NEAREST);Me.bindFramebuffer(I.READ_FRAMEBUFFER,null),Me.bindFramebuffer(I.DRAW_FRAMEBUFFER,null)}else if(z!==0||w.isRenderTargetTexture||y.has(w)){const Ut=y.get(w),$n=y.get(F);Me.bindFramebuffer(I.READ_FRAMEBUFFER,sd),Me.bindFramebuffer(I.DRAW_FRAMEBUFFER,rd);for(let Dt=0;Dt<ye;Dt++)wi?I.framebufferTextureLayer(I.READ_FRAMEBUFFER,I.COLOR_ATTACHMENT0,Ut.__webglTexture,z,Ge+Dt):I.framebufferTexture2D(I.READ_FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_2D,Ut.__webglTexture,z),ht?I.framebufferTextureLayer(I.DRAW_FRAMEBUFFER,I.COLOR_ATTACHMENT0,$n.__webglTexture,he,St+Dt):I.framebufferTexture2D(I.DRAW_FRAMEBUFFER,I.COLOR_ATTACHMENT0,I.TEXTURE_2D,$n.__webglTexture,he),z!==0?I.blitFramebuffer(be,Fe,pe,ue,Te,rt,pe,ue,I.COLOR_BUFFER_BIT,I.NEAREST):ht?I.copyTexSubImage3D(Se,he,Te,rt,St+Dt,be,Fe,pe,ue):I.copyTexSubImage2D(Se,he,Te,rt,be,Fe,pe,ue);Me.bindFramebuffer(I.READ_FRAMEBUFFER,null),Me.bindFramebuffer(I.DRAW_FRAMEBUFFER,null)}else ht?w.isDataTexture||w.isData3DTexture?I.texSubImage3D(Se,he,Te,rt,St,pe,ue,ye,at,Bt,vt.data):F.isCompressedArrayTexture?I.compressedTexSubImage3D(Se,he,Te,rt,St,pe,ue,ye,at,vt.data):I.texSubImage3D(Se,he,Te,rt,St,pe,ue,ye,at,Bt,vt):w.isDataTexture?I.texSubImage2D(I.TEXTURE_2D,he,Te,rt,pe,ue,at,Bt,vt.data):w.isCompressedTexture?I.compressedTexSubImage2D(I.TEXTURE_2D,he,Te,rt,vt.width,vt.height,at,vt.data):I.texSubImage2D(I.TEXTURE_2D,he,Te,rt,pe,ue,at,Bt,vt);I.pixelStorei(I.UNPACK_ROW_LENGTH,jt),I.pixelStorei(I.UNPACK_IMAGE_HEIGHT,$e),I.pixelStorei(I.UNPACK_SKIP_PIXELS,ln),I.pixelStorei(I.UNPACK_SKIP_ROWS,vn),I.pixelStorei(I.UNPACK_SKIP_IMAGES,hi),he===0&&F.generateMipmaps&&I.generateMipmap(Se),Me.unbindTexture()},this.initRenderTarget=function(w){y.get(w).__webglFramebuffer===void 0&&N.setupRenderTarget(w)},this.initTexture=function(w){w.isCubeTexture?N.setTextureCube(w,0):w.isData3DTexture?N.setTexture3D(w,0):w.isDataArrayTexture||w.isCompressedArrayTexture?N.setTexture2DArray(w,0):N.setTexture2D(w,0),Me.unbindTexture()},this.resetState=function(){C=0,D=0,O=null,Me.reset(),te.reset()},typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}get coordinateSystem(){return En}get outputColorSpace(){return this._outputColorSpace}set outputColorSpace(e){this._outputColorSpace=e;const t=this.getContext();t.drawingBufferColorSpace=We._getDrawingBufferColorSpace(e),t.unpackColorSpace=We._getUnpackColorSpace()}}class Sx{constructor(){this.items=[],this.elapsed=0,this.delta=0,this.last=performance.now()}add(e,t,n){this.items.push({name:e,priority:t,fn:n}),this.items.sort((i,s)=>i.priority-s.priority)}tick(e=performance.now()){const t=(e-this.last)/1e3;this.last=e,this.delta=Math.min(t,.05),this.elapsed+=this.delta;for(const n of this.items)n.fn(this.delta,this.elapsed)}}const _i=r=>Math.round(r*1e3)/1e3;class bx{#e;#n;#t=0;frame=0;constructor(e){this.#e=e}ready(){const{world:e,vehicle:t,renderer:n}=this.#e;return!!(e&&t&&n)}carModelName(){const e=this.#e.vehicle.modelRoot.children[0];return e?e.name||"(an unnamed box)":!1}startDriving(){this.#e.startDriving()}freeze(){const{renderer:e,rendererSystem:t,ticker:n,physics:i,vehicle:s}=this.#e;e.setAnimationLoop(null),this.#n=t.render.bind(t),t.render=()=>{},n.last=0,i.accumulator=0,this.frame=0,this.startDriving(),this.#t=0;const a=s.respawn.bind(s);s.respawn=(...l)=>(this.#t+=1,a(...l))}step(e,t){const n=this.#e;for(let i=0;i<e;i+=1)if(this.frame+=1,n.ticker.last=0,n.loop(1e3/60),t&&t(i)===!1)return i+1;return e}hold(e,{clearPresses:t=!1}={}){const{input:n}=this.#e;for(const i of Object.keys(n.actions))n.actions[i]=e.includes(i);t&&n.pressed.clear()}press(e){this.#e.input.pressed.add(e)}get forward(){return this.#e.input.actions.forward}set forward(e){this.#e.input.actions.forward=e}respawnCar(e,t){this.#e.vehicle.respawn(e,t)}placeCar({stop:e,position:t,heading:n}){const i=this.#e;e!==void 0?i.respawn(e):this.respawnCar(t,n),i.vehicle.controller.steering=0,i.vehicle.controller.throttle=0,i.physics.accumulator=0}get carPosition(){return this.#e.vehicle.position}get carVelocity(){return this.#e.vehicle.body.linvel()}get heading(){return this.#e.vehicle.heading}get carGroup(){return this.#e.vehicle.group}get headlightStrength(){return this.#e.vehicle.headlightBeam.intensity}carState(){const{vehicle:e}=this.#e,t=e.body.translation(),n=e.body.linvel(),i=e.body.rotation(),s=e.controller.driveState||{};return{x:_i(t.x),y:_i(t.y),z:_i(t.z),speed:_i(Math.hypot(n.x,n.z)),rise:_i(n.y),heading:_i(e.heading),nose:_i(2*(i.y*i.z-i.w*i.x)),wheels:e.controller.groundedWheels,burnout:!!s.burnout,wheelie:!!s.wheelie,boost:!!s.boost}}wheelState(e){const t=this.#e.vehicle.controller.controller;return{sideImpulse:t.wheelSideImpulse(e),contact:t.wheelIsInContact(e)}}heightAt(e,t){return this.#e.world.island.heightAt(e,t)}depthAt(e,t){return this.#e.world.island.depthAt(e,t)}roadPoseNear(e,t,n,i){return this.#e.world.island.roadPoseNear(e,t,n,i)}roadLines(){return this.#e.world.island.roads.map(({points:e})=>e.slice())}stopPlaces(){const{stops:e}=this.#e.world;return[...e.places.keys()].map(t=>{const{middle:n,front:i}=e.placeOf(t);return{id:t,middle:n.clone(),front:i.clone()}})}lamps(){const{world:e,vehicle:t}=this.#e;return e.lamps.lamps.map(n=>({x:n.x,z:n.z,get standing(){return n.standing},get position(){return n.body.translation()},get velocity(){return n.body.linvel()},get weightAgainstCar(){return n.body.mass()/t.body.mass()}}))}clearSpray(){for(const e of this.#e.world.wake.drops)e.life=0}get wakePieces(){return this.#e.world.wake.piecesLaid}get dropsFlying(){return this.#e.world.wake.drops.filter(e=>e.life>0).length}setCircuitActive(e){this.#e.world.circuit.active=e}startCircuit(){return this.#t=0,this.#e.startCircuit(),this.#e.world.checkpoints.map(({x:e,z:t})=>({x:e,z:t}))}circuitState(){const{finishedCount:e,checkpoint:t,lastLap:n}=this.#e.world.circuit;return{finishedCount:e,checkpoint:t,lastLap:n,respawns:this.#t}}get onRoad(){return this.#e.world.surfaceState?.onRoad}surfaceAt(e,t){const n=this.#e.world.getSurfaceInfo({x:e,z:t});return n&&{...n}}saveSurfaceState(){const{world:e}=this.#e,t=e.surfaceState;return()=>{e.surfaceState=t}}holdSurface(e,t){const{world:n}=this.#e,{island:i}=n,s=Object.getOwnPropertyDescriptor(n,"getSurfaceInfo"),a=Object.getOwnPropertyDescriptor(i,"depthAt");return n.getSurfaceInfo=()=>e,i.depthAt=()=>t,()=>{s?Object.defineProperty(n,"getSurfaceInfo",s):delete n.getSurfaceInfo,a?Object.defineProperty(i,"depthAt",a):delete i.depthAt}}addGround({position:e,halfSize:t,heading:n,friction:i,restitution:s}){const{world:a,RAPIER:l}=this.#e.physics,c=a.createRigidBody(l.RigidBodyDesc.fixed().setTranslation(...e).setRotation({x:0,y:Math.sin(n/2),z:0,w:Math.cos(n/2)})),u=()=>a.removeRigidBody(c);try{a.createCollider(l.ColliderDesc.cuboid(...t).setFriction(i).setRestitution(s),c)}catch(f){throw u(),f}return u}zones(){return this.#e.world.zones.map(({id:e,achievement:t,position:n,radius:i})=>({id:e,achievement:t,position:{x:n.x,z:n.z},radius:i}))}stopForArrival(e){const{world:t}=this.#e,n=t.zones[e],{position:i,heading:s}=t.getRespawnPose(n.id);return{name:n.name,hrefs:(n.actions||[]).map(a=>a.href),respawn:{x:i.x,z:i.z,heading:s}}}get activeStopId(){return this.#e.activeZone?.id??null}openStop(e){const{world:t,ui:n}=this.#e;n.openZone(t.zones[e])}closePanel(){this.#e.ui.closePanel()}summonPotato(){this.#e.summonPotato()}potatoFarm(){const e=this.#e.world.potatoFarm,t=e.canvas.getContext("2d").getImageData(0,0,e.canvas.width,e.canvas.height).data;let n=0;for(let i=0;i<t.length;i+=4)n=n*31+t[i]+t[i+1]*3+t[i+2]*7>>>0;return{potatoes:e.potatoes.filter(i=>i.out).map(({mesh:i,body:s})=>({y:s.translation().y,inScene:!!i.parent&&i.visible})),sign:e.written&&{...e.written,lines:[...e.written.lines]},picture:n}}holdSharedPotatoCount(e){const t=this.#e.world.potatoFarm,n=t.sharedCount;return t.sharedCount=e,t.write(),()=>{t.sharedCount=n,t.write()}}contentProblems(){return[...this.#e.content.problems]}achievements(){const{achievements:e}=this.#e.ui;return{defined:e.definitions.map(t=>t.id),unlocked:[...e.unlocked]}}presentationPose(e){const t=this.#e.world.getPresentationPose(e);return{from:t.position.toArray(),at:t.target.toArray(),fov:t.fov}}colliders(){return this.#e.physics.getColliderDebugData()}get quality(){return this.#e.world.landscapeQuality}get scene(){return this.#e.scene}get camera(){return this.#e.camera}get renderer(){return this.#e.renderer}get canvas(){return this.renderer.domElement}aim(e){const t=this.camera;t.position.set(e.from[0],e.from[1],e.from[2]),t.fov=e.fov||50,t.updateProjectionMatrix(),t.lookAt(e.at[0],e.at[1],e.at[2]),t.updateMatrixWorld(!0)}render({count:e=!1}={}){e&&(this.renderer.info.autoReset=!1,this.renderer.info.reset()),this.#n?this.#n():this.#e.rendererSystem.render()}get renderStats(){const{calls:e,triangles:t}=this.renderer.info.render;return{calls:e,triangles:t}}}const Cr="../cv.html",Wa="../projects.html",wx={education:["Education"],career:["Professional Experience","Skills"],awards:["Certificates","Awards & Activities"]},Mh="security",Sh="Cyber Security";class Wl{constructor(){this.blocks={},this.projects=[],this.problems=[]}static async load(){const e=new Wl,[t,n]=await Promise.all([e.readPage(Cr),e.readPage(Wa)]);e.readProjects(n);for(const[i,s]of Object.entries(wx))e.blocks[i]=s.flatMap(a=>e.readCvBlock(t,a));return e.blocks.security=e.readSecurity(t),e}blocksFor(e){return this.blocks[e]||[]}async readPage(e){try{const t=await fetch(e,{cache:"no-cache"});if(!t.ok)throw new Error(`the server answered ${t.status}`);return new DOMParser().parseFromString(await t.text(),"text/html")}catch(t){return this.problems.push(`${e} could not be read: ${t.message}`),null}}readCvBlock(e,t){const n=e&&[...e.querySelectorAll(".cv-block")].find(a=>si(a.querySelector("h3"))===t);if(!n)return[this.missing(`${Cr} has no block headed "${t}"`,"the CV page")];const i=[...n.querySelectorAll(".cv-role")];if(i.length)return i.map(a=>{const l=si(a.querySelector(".cv-role-head span"));return{heading:si(a.querySelector("h4")),note:l,lines:Xa(a,"li, p")}});const s=Xa(n,"li, p, .cv-project-grid span");return s.length?[{heading:t,lines:s}]:[this.missing(`the "${t}" block of ${Cr} holds no text`,"the CV page")]}readProjects(e){const t=e?[...e.querySelectorAll(".work-card")]:[];this.projects=t.map(n=>{const i=n.querySelector("h3 a");return{title:si(n.querySelector("h3")),meta:Xa(n,".work-meta span").join(", "),text:si(n.querySelector(".work-body > p")),href:i?Tx(i.getAttribute("href")):null,categories:(n.dataset.categories||"").split(/\s+/).filter(Boolean)}}).filter(n=>n.title),e&&!this.projects.length&&this.problems.push(`${Wa} holds no project cards`)}readSecurity(e){const t=[],n=this.projects.filter(s=>s.categories.includes(Mh));n.length?t.push({heading:"Security projects",lines:n.map(s=>`${s.title}: ${s.text}`)}):t.push(this.missing(`${Wa} has no project in the "${Mh}" category`,"the projects page"));const i=e&&[...e.querySelectorAll(".cv-skill-groups p")].find(s=>si(s.querySelector("strong")).startsWith(Sh));return i?t.push({heading:"Tools",lines:[si(i).replace(/^[^:]*:\s*/,"")]}):t.push(this.missing(`${Cr} has no skills line starting "${Sh}"`,"the CV page")),t}missing(e,t){return this.problems.push(e),{heading:null,lines:[`This part could not be loaded. It is on ${t}.`]}}}function si(r){return r?r.textContent.replace(/\s+/g," ").trim():""}function Xa(r,e){return[...r.querySelectorAll(e)].map(si).filter(Boolean)}function Tx(r){return r?/^[a-z][a-z0-9+.-]*:|^\/\//i.test(r)?r:`../${r.replace(/^\.\//,"")}`:null}const bh={KeyW:"forward",ArrowUp:"forward",KeyS:"backward",ArrowDown:"backward",KeyA:"left",ArrowLeft:"left",KeyD:"right",ArrowRight:"right",ShiftLeft:"boost",ShiftRight:"boost",KeyB:"brake",Space:"handbrake",KeyF:"jump",KeyE:"interact",Enter:"interact",KeyR:"respawn",KeyM:"map",Escape:"menu",KeyH:"lights",KeyP:"potato"};class Ex{constructor(e){this.canvas=e,this.actions={forward:!1,backward:!1,left:!1,right:!1,boost:!1,handbrake:!1,brake:!1,jump:!1,interact:!1,respawn:!1,map:!1,menu:!1,lights:!1,potato:!1},this.pressed=new Set,this.pointer={dragging:!1,lastX:0,lastY:0,orbitX:0,orbitY:0,zoom:1},this.joystick={x:0,y:0},this.mode="keyboard",this.enabled=!0,this.setupKeyboard(),this.setupPointer(),this.setupTouch()}setupKeyboard(){window.addEventListener("keydown",t=>{if(t.ctrlKey||t.altKey||t.metaKey)return;const n=bh[t.code];n&&(t.preventDefault(),t.stopPropagation(),this.actions[n]||this.pressed.add(n),this.actions[n]=!0,this.mode="keyboard")}),window.addEventListener("keyup",t=>{const n=bh[t.code];n&&(t.preventDefault(),t.stopPropagation(),this.actions[n]=!1)});const e=()=>{for(const t of Object.keys(this.actions))this.actions[t]=!1};window.addEventListener("blur",e),document.addEventListener("visibilitychange",()=>{document.hidden&&e()})}setupPointer(){this.canvas.addEventListener("pointerdown",t=>{this.pointer.dragging=!0,this.pointer.lastX=t.clientX,this.pointer.lastY=t.clientY,this.canvas.setPointerCapture(t.pointerId)}),this.canvas.addEventListener("pointermove",t=>{if(!this.pointer.dragging)return;const n=t.clientX-this.pointer.lastX,i=t.clientY-this.pointer.lastY;this.pointer.lastX=t.clientX,this.pointer.lastY=t.clientY,this.pointer.orbitX+=n*.006,this.pointer.orbitY=Math.max(-.52,Math.min(.42,this.pointer.orbitY+i*.004)),this.mode=t.pointerType==="touch"?"touch":"pointer"});const e=t=>{this.pointer.dragging=!1,this.canvas.hasPointerCapture(t.pointerId)&&this.canvas.releasePointerCapture(t.pointerId)};this.canvas.addEventListener("pointerup",e),this.canvas.addEventListener("pointercancel",e),window.addEventListener("wheel",t=>{this.pointer.zoom=Math.max(.7,Math.min(1.55,this.pointer.zoom+Math.sign(t.deltaY)*.08))},{passive:!0})}setupTouch(){const e=document.getElementById("touch-stick"),t=document.getElementById("touch-knob"),n=document.getElementById("touch-boost"),i=document.getElementById("touch-jump"),s=document.getElementById("touch-action");if(!e||!t||!n||!i||!s)return;let a=null,l={x:0,y:0};const c=(o,h)=>{const d=o-l.x,p=h-l.y,_=54,g=Math.max(1,Math.hypot(d,p)),m=Math.min(1,_/g),x=d*m,M=p*m;this.joystick.x=x/_,this.joystick.y=M/_,t.style.transform=`translate(calc(-50% + ${x}px), calc(-50% + ${M}px))`,this.mode="touch"};e.addEventListener("pointerdown",o=>{o.preventDefault(),a=o.pointerId,e.setPointerCapture(a);const h=e.getBoundingClientRect();l={x:h.left+h.width/2,y:h.top+h.height/2},c(o.clientX,o.clientY)}),e.addEventListener("pointermove",o=>{o.pointerId===a&&(o.preventDefault(),c(o.clientX,o.clientY))});const u=o=>{o.pointerId===a&&(a=null,this.joystick.x=0,this.joystick.y=0,t.style.transform="translate(-50%, -50%)")};e.addEventListener("pointerup",u),e.addEventListener("pointercancel",u);const f=(o,h)=>{o.addEventListener("pointerdown",p=>{p.preventDefault(),this.actions[h]=!0,this.pressed.add(h),this.mode="touch"});const d=()=>{this.actions[h]=!1};o.addEventListener("pointerup",d),o.addEventListener("pointercancel",d),o.addEventListener("pointerleave",d)};f(n,"boost"),f(i,"jump"),s.addEventListener("click",()=>{this.pressed.add("interact"),this.actions.interact=!0,requestAnimationFrame(()=>{this.actions.interact=!1})})}updateGamepad(){const e=navigator.getGamepads?.()[0];if(!e)return;const t=Math.abs(e.axes[0])>.15?e.axes[0]:0,n=Math.abs(e.axes[1])>.15?e.axes[1]:0;this.joystick.x=t,this.joystick.y=n,this.actions.forward=n<-.25||e.buttons[7]?.pressed,this.actions.backward=n>.25||e.buttons[6]?.pressed,this.actions.left=t<-.25,this.actions.right=t>.25,this.actions.boost=!!e.buttons[1]?.pressed,this.actions.handbrake=!!e.buttons[5]?.pressed,this.actions.jump=!!e.buttons[3]?.pressed,this.actions.brake=!!e.buttons[2]?.pressed,e.buttons[0]?.pressed&&this.pressed.add("interact"),e.buttons[9]?.pressed&&this.pressed.add("menu"),e.buttons[8]?.pressed&&this.pressed.add("respawn"),e.buttons[4]?.pressed&&this.pressed.add("potato"),this.mode="gamepad"}update(){this.updateGamepad()}consume(e){const t=this.pressed.has(e);return this.pressed.delete(e),t}clearTransient(){this.pressed.clear()}}var Rs=typeof globalThis<"u"?globalThis:typeof window<"u"?window:typeof global<"u"?global:typeof self<"u"?self:{},qa={};var wh;function Ax(){return wh||(wh=1,(function(r){(function(){var e=function(){this.init()};e.prototype={init:function(){var o=this||t;return o._counter=1e3,o._html5AudioPool=[],o.html5PoolSize=10,o._codecs={},o._howls=[],o._muted=!1,o._volume=1,o._canPlayEvent="canplaythrough",o._navigator=typeof window<"u"&&window.navigator?window.navigator:null,o.masterGain=null,o.noAudio=!1,o.usingWebAudio=!0,o.autoSuspend=!0,o.ctx=null,o.autoUnlock=!0,o._setup(),o},volume:function(o){var h=this||t;if(o=parseFloat(o),h.ctx||f(),typeof o<"u"&&o>=0&&o<=1){if(h._volume=o,h._muted)return h;h.usingWebAudio&&h.masterGain.gain.setValueAtTime(o,t.ctx.currentTime);for(var d=0;d<h._howls.length;d++)if(!h._howls[d]._webAudio)for(var p=h._howls[d]._getSoundIds(),_=0;_<p.length;_++){var g=h._howls[d]._soundById(p[_]);g&&g._node&&(g._node.volume=g._volume*o)}return h}return h._volume},mute:function(o){var h=this||t;h.ctx||f(),h._muted=o,h.usingWebAudio&&h.masterGain.gain.setValueAtTime(o?0:h._volume,t.ctx.currentTime);for(var d=0;d<h._howls.length;d++)if(!h._howls[d]._webAudio)for(var p=h._howls[d]._getSoundIds(),_=0;_<p.length;_++){var g=h._howls[d]._soundById(p[_]);g&&g._node&&(g._node.muted=o?!0:g._muted)}return h},stop:function(){for(var o=this||t,h=0;h<o._howls.length;h++)o._howls[h].stop();return o},unload:function(){for(var o=this||t,h=o._howls.length-1;h>=0;h--)o._howls[h].unload();return o.usingWebAudio&&o.ctx&&typeof o.ctx.close<"u"&&(o.ctx.close(),o.ctx=null,f()),o},codecs:function(o){return(this||t)._codecs[o.replace(/^x-/,"")]},_setup:function(){var o=this||t;if(o.state=o.ctx&&o.ctx.state||"suspended",o._autoSuspend(),!o.usingWebAudio)if(typeof Audio<"u")try{var h=new Audio;typeof h.oncanplaythrough>"u"&&(o._canPlayEvent="canplay")}catch{o.noAudio=!0}else o.noAudio=!0;try{var h=new Audio;h.muted&&(o.noAudio=!0)}catch{}return o.noAudio||o._setupCodecs(),o},_setupCodecs:function(){var o=this||t,h=null;try{h=typeof Audio<"u"?new Audio:null}catch{return o}if(!h||typeof h.canPlayType!="function")return o;var d=h.canPlayType("audio/mpeg;").replace(/^no$/,""),p=o._navigator?o._navigator.userAgent:"",_=p.match(/OPR\/(\d+)/g),g=_&&parseInt(_[0].split("/")[1],10)<33,m=p.indexOf("Safari")!==-1&&p.indexOf("Chrome")===-1,x=p.match(/Version\/(.*?) /),M=m&&x&&parseInt(x[1],10)<15;return o._codecs={mp3:!!(!g&&(d||h.canPlayType("audio/mp3;").replace(/^no$/,""))),mpeg:!!d,opus:!!h.canPlayType('audio/ogg; codecs="opus"').replace(/^no$/,""),ogg:!!h.canPlayType('audio/ogg; codecs="vorbis"').replace(/^no$/,""),oga:!!h.canPlayType('audio/ogg; codecs="vorbis"').replace(/^no$/,""),wav:!!(h.canPlayType('audio/wav; codecs="1"')||h.canPlayType("audio/wav")).replace(/^no$/,""),aac:!!h.canPlayType("audio/aac;").replace(/^no$/,""),caf:!!h.canPlayType("audio/x-caf;").replace(/^no$/,""),m4a:!!(h.canPlayType("audio/x-m4a;")||h.canPlayType("audio/m4a;")||h.canPlayType("audio/aac;")).replace(/^no$/,""),m4b:!!(h.canPlayType("audio/x-m4b;")||h.canPlayType("audio/m4b;")||h.canPlayType("audio/aac;")).replace(/^no$/,""),mp4:!!(h.canPlayType("audio/x-mp4;")||h.canPlayType("audio/mp4;")||h.canPlayType("audio/aac;")).replace(/^no$/,""),weba:!!(!M&&h.canPlayType('audio/webm; codecs="vorbis"').replace(/^no$/,"")),webm:!!(!M&&h.canPlayType('audio/webm; codecs="vorbis"').replace(/^no$/,"")),dolby:!!h.canPlayType('audio/mp4; codecs="ec-3"').replace(/^no$/,""),flac:!!(h.canPlayType("audio/x-flac;")||h.canPlayType("audio/flac;")).replace(/^no$/,"")},o},_unlockAudio:function(){var o=this||t;if(!(o._audioUnlocked||!o.ctx)){o._audioUnlocked=!1,o.autoUnlock=!1,!o._mobileUnloaded&&o.ctx.sampleRate!==44100&&(o._mobileUnloaded=!0,o.unload()),o._scratchBuffer=o.ctx.createBuffer(1,1,22050);var h=function(d){for(;o._html5AudioPool.length<o.html5PoolSize;)try{var p=new Audio;p._unlocked=!0,o._releaseHtml5Audio(p)}catch{o.noAudio=!0;break}for(var _=0;_<o._howls.length;_++)if(!o._howls[_]._webAudio)for(var g=o._howls[_]._getSoundIds(),m=0;m<g.length;m++){var x=o._howls[_]._soundById(g[m]);x&&x._node&&!x._node._unlocked&&(x._node._unlocked=!0,x._node.load())}o._autoResume();var M=o.ctx.createBufferSource();M.buffer=o._scratchBuffer,M.connect(o.ctx.destination),typeof M.start>"u"?M.noteOn(0):M.start(0),typeof o.ctx.resume=="function"&&o.ctx.resume(),M.onended=function(){M.disconnect(0),o._audioUnlocked=!0,document.removeEventListener("touchstart",h,!0),document.removeEventListener("touchend",h,!0),document.removeEventListener("click",h,!0),document.removeEventListener("keydown",h,!0);for(var S=0;S<o._howls.length;S++)o._howls[S]._emit("unlock")}};return document.addEventListener("touchstart",h,!0),document.addEventListener("touchend",h,!0),document.addEventListener("click",h,!0),document.addEventListener("keydown",h,!0),o}},_obtainHtml5Audio:function(){var o=this||t;if(o._html5AudioPool.length)return o._html5AudioPool.pop();var h=new Audio().play();return h&&typeof Promise<"u"&&(h instanceof Promise||typeof h.then=="function")&&h.catch(function(){console.warn("HTML5 Audio pool exhausted, returning potentially locked audio object.")}),new Audio},_releaseHtml5Audio:function(o){var h=this||t;return o._unlocked&&h._html5AudioPool.push(o),h},_autoSuspend:function(){var o=this;if(!(!o.autoSuspend||!o.ctx||typeof o.ctx.suspend>"u"||!t.usingWebAudio)){for(var h=0;h<o._howls.length;h++)if(o._howls[h]._webAudio){for(var d=0;d<o._howls[h]._sounds.length;d++)if(!o._howls[h]._sounds[d]._paused)return o}return o._suspendTimer&&clearTimeout(o._suspendTimer),o._suspendTimer=setTimeout(function(){if(o.autoSuspend){o._suspendTimer=null,o.state="suspending";var p=function(){o.state="suspended",o._resumeAfterSuspend&&(delete o._resumeAfterSuspend,o._autoResume())};o.ctx.suspend().then(p,p)}},3e4),o}},_autoResume:function(){var o=this;if(!(!o.ctx||typeof o.ctx.resume>"u"||!t.usingWebAudio))return o.state==="running"&&o.ctx.state!=="interrupted"&&o._suspendTimer?(clearTimeout(o._suspendTimer),o._suspendTimer=null):o.state==="suspended"||o.state==="running"&&o.ctx.state==="interrupted"?(o.ctx.resume().then(function(){o.state="running";for(var h=0;h<o._howls.length;h++)o._howls[h]._emit("resume")}),o._suspendTimer&&(clearTimeout(o._suspendTimer),o._suspendTimer=null)):o.state==="suspending"&&(o._resumeAfterSuspend=!0),o}};var t=new e,n=function(o){var h=this;if(!o.src||o.src.length===0){console.error("An array of source files must be passed with any new Howl.");return}h.init(o)};n.prototype={init:function(o){var h=this;return t.ctx||f(),h._autoplay=o.autoplay||!1,h._format=typeof o.format!="string"?o.format:[o.format],h._html5=o.html5||!1,h._muted=o.mute||!1,h._loop=o.loop||!1,h._pool=o.pool||5,h._preload=typeof o.preload=="boolean"||o.preload==="metadata"?o.preload:!0,h._rate=o.rate||1,h._sprite=o.sprite||{},h._src=typeof o.src!="string"?o.src:[o.src],h._volume=o.volume!==void 0?o.volume:1,h._xhr={method:o.xhr&&o.xhr.method?o.xhr.method:"GET",headers:o.xhr&&o.xhr.headers?o.xhr.headers:null,withCredentials:o.xhr&&o.xhr.withCredentials?o.xhr.withCredentials:!1},h._duration=0,h._state="unloaded",h._sounds=[],h._endTimers={},h._queue=[],h._playLock=!1,h._onend=o.onend?[{fn:o.onend}]:[],h._onfade=o.onfade?[{fn:o.onfade}]:[],h._onload=o.onload?[{fn:o.onload}]:[],h._onloaderror=o.onloaderror?[{fn:o.onloaderror}]:[],h._onplayerror=o.onplayerror?[{fn:o.onplayerror}]:[],h._onpause=o.onpause?[{fn:o.onpause}]:[],h._onplay=o.onplay?[{fn:o.onplay}]:[],h._onstop=o.onstop?[{fn:o.onstop}]:[],h._onmute=o.onmute?[{fn:o.onmute}]:[],h._onvolume=o.onvolume?[{fn:o.onvolume}]:[],h._onrate=o.onrate?[{fn:o.onrate}]:[],h._onseek=o.onseek?[{fn:o.onseek}]:[],h._onunlock=o.onunlock?[{fn:o.onunlock}]:[],h._onresume=[],h._webAudio=t.usingWebAudio&&!h._html5,typeof t.ctx<"u"&&t.ctx&&t.autoUnlock&&t._unlockAudio(),t._howls.push(h),h._autoplay&&h._queue.push({event:"play",action:function(){h.play()}}),h._preload&&h._preload!=="none"&&h.load(),h},load:function(){var o=this,h=null;if(t.noAudio){o._emit("loaderror",null,"No audio support.");return}typeof o._src=="string"&&(o._src=[o._src]);for(var d=0;d<o._src.length;d++){var p,_;if(o._format&&o._format[d])p=o._format[d];else{if(_=o._src[d],typeof _!="string"){o._emit("loaderror",null,"Non-string found in selected audio sources - ignoring.");continue}p=/^data:audio\/([^;,]+);/i.exec(_),p||(p=/\.([^.]+)$/.exec(_.split("?",1)[0])),p&&(p=p[1].toLowerCase())}if(p||console.warn('No file extension was found. Consider using the "format" property or specify an extension.'),p&&t.codecs(p)){h=o._src[d];break}}if(!h){o._emit("loaderror",null,"No codec support for selected audio sources.");return}return o._src=h,o._state="loading",window.location.protocol==="https:"&&h.slice(0,5)==="http:"&&(o._html5=!0,o._webAudio=!1),new i(o),o._webAudio&&a(o),o},play:function(o,h){var d=this,p=null;if(typeof o=="number")p=o,o=null;else{if(typeof o=="string"&&d._state==="loaded"&&!d._sprite[o])return null;if(typeof o>"u"&&(o="__default",!d._playLock)){for(var _=0,g=0;g<d._sounds.length;g++)d._sounds[g]._paused&&!d._sounds[g]._ended&&(_++,p=d._sounds[g]._id);_===1?o=null:p=null}}var m=p?d._soundById(p):d._inactiveSound();if(!m)return null;if(p&&!o&&(o=m._sprite||"__default"),d._state!=="loaded"){m._sprite=o,m._ended=!1;var x=m._id;return d._queue.push({event:"play",action:function(){d.play(x)}}),x}if(p&&!m._paused)return h||d._loadQueue("play"),m._id;d._webAudio&&t._autoResume();var M=Math.max(0,m._seek>0?m._seek:d._sprite[o][0]/1e3),S=Math.max(0,(d._sprite[o][0]+d._sprite[o][1])/1e3-M),E=S*1e3/Math.abs(m._rate),T=d._sprite[o][0]/1e3,P=(d._sprite[o][0]+d._sprite[o][1])/1e3;m._sprite=o,m._ended=!1;var v=function(){m._paused=!1,m._seek=M,m._start=T,m._stop=P,m._loop=!!(m._loop||d._sprite[o][2])};if(M>=P){d._ended(m);return}var b=m._node;if(d._webAudio){var U=function(){d._playLock=!1,v(),d._refreshBuffer(m);var B=m._muted||d._muted?0:m._volume;b.gain.setValueAtTime(B,t.ctx.currentTime),m._playStart=t.ctx.currentTime,typeof b.bufferSource.start>"u"?m._loop?b.bufferSource.noteGrainOn(0,M,86400):b.bufferSource.noteGrainOn(0,M,S):m._loop?b.bufferSource.start(0,M,86400):b.bufferSource.start(0,M,S),E!==1/0&&(d._endTimers[m._id]=setTimeout(d._ended.bind(d,m),E)),h||setTimeout(function(){d._emit("play",m._id),d._loadQueue()},0)};t.state==="running"&&t.ctx.state!=="interrupted"?U():(d._playLock=!0,d.once("resume",U),d._clearTimer(m._id))}else{var C=function(){b.currentTime=M,b.muted=m._muted||d._muted||t._muted||b.muted,b.volume=m._volume*t.volume(),b.playbackRate=m._rate;try{var B=b.play();if(B&&typeof Promise<"u"&&(B instanceof Promise||typeof B.then=="function")?(d._playLock=!0,v(),B.then(function(){d._playLock=!1,b._unlocked=!0,h?d._loadQueue():d._emit("play",m._id)}).catch(function(){d._playLock=!1,d._emit("playerror",m._id,"Playback was unable to start. This is most commonly an issue on mobile devices and Chrome where playback was not within a user interaction."),m._ended=!0,m._paused=!0})):h||(d._playLock=!1,v(),d._emit("play",m._id)),b.playbackRate=m._rate,b.paused){d._emit("playerror",m._id,"Playback was unable to start. This is most commonly an issue on mobile devices and Chrome where playback was not within a user interaction.");return}o!=="__default"||m._loop?d._endTimers[m._id]=setTimeout(d._ended.bind(d,m),E):(d._endTimers[m._id]=function(){d._ended(m),b.removeEventListener("ended",d._endTimers[m._id],!1)},b.addEventListener("ended",d._endTimers[m._id],!1))}catch(G){d._emit("playerror",m._id,G)}};b.src==="data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA"&&(b.src=d._src,b.load());var D=window&&window.ejecta||!b.readyState&&t._navigator.isCocoonJS;if(b.readyState>=3||D)C();else{d._playLock=!0,d._state="loading";var O=function(){d._state="loaded",C(),b.removeEventListener(t._canPlayEvent,O,!1)};b.addEventListener(t._canPlayEvent,O,!1),d._clearTimer(m._id)}}return m._id},pause:function(o){var h=this;if(h._state!=="loaded"||h._playLock)return h._queue.push({event:"pause",action:function(){h.pause(o)}}),h;for(var d=h._getSoundIds(o),p=0;p<d.length;p++){h._clearTimer(d[p]);var _=h._soundById(d[p]);if(_&&!_._paused&&(_._seek=h.seek(d[p]),_._rateSeek=0,_._paused=!0,h._stopFade(d[p]),_._node))if(h._webAudio){if(!_._node.bufferSource)continue;typeof _._node.bufferSource.stop>"u"?_._node.bufferSource.noteOff(0):_._node.bufferSource.stop(0),h._cleanBuffer(_._node)}else(!isNaN(_._node.duration)||_._node.duration===1/0)&&_._node.pause();arguments[1]||h._emit("pause",_?_._id:null)}return h},stop:function(o,h){var d=this;if(d._state!=="loaded"||d._playLock)return d._queue.push({event:"stop",action:function(){d.stop(o)}}),d;for(var p=d._getSoundIds(o),_=0;_<p.length;_++){d._clearTimer(p[_]);var g=d._soundById(p[_]);g&&(g._seek=g._start||0,g._rateSeek=0,g._paused=!0,g._ended=!0,d._stopFade(p[_]),g._node&&(d._webAudio?g._node.bufferSource&&(typeof g._node.bufferSource.stop>"u"?g._node.bufferSource.noteOff(0):g._node.bufferSource.stop(0),d._cleanBuffer(g._node)):(!isNaN(g._node.duration)||g._node.duration===1/0)&&(g._node.currentTime=g._start||0,g._node.pause(),g._node.duration===1/0&&d._clearSound(g._node))),h||d._emit("stop",g._id))}return d},mute:function(o,h){var d=this;if(d._state!=="loaded"||d._playLock)return d._queue.push({event:"mute",action:function(){d.mute(o,h)}}),d;if(typeof h>"u")if(typeof o=="boolean")d._muted=o;else return d._muted;for(var p=d._getSoundIds(h),_=0;_<p.length;_++){var g=d._soundById(p[_]);g&&(g._muted=o,g._interval&&d._stopFade(g._id),d._webAudio&&g._node?g._node.gain.setValueAtTime(o?0:g._volume,t.ctx.currentTime):g._node&&(g._node.muted=t._muted?!0:o),d._emit("mute",g._id))}return d},volume:function(){var o=this,h=arguments,d,p;if(h.length===0)return o._volume;if(h.length===1||h.length===2&&typeof h[1]>"u"){var _=o._getSoundIds(),g=_.indexOf(h[0]);g>=0?p=parseInt(h[0],10):d=parseFloat(h[0])}else h.length>=2&&(d=parseFloat(h[0]),p=parseInt(h[1],10));var m;if(typeof d<"u"&&d>=0&&d<=1){if(o._state!=="loaded"||o._playLock)return o._queue.push({event:"volume",action:function(){o.volume.apply(o,h)}}),o;typeof p>"u"&&(o._volume=d),p=o._getSoundIds(p);for(var x=0;x<p.length;x++)m=o._soundById(p[x]),m&&(m._volume=d,h[2]||o._stopFade(p[x]),o._webAudio&&m._node&&!m._muted?m._node.gain.setValueAtTime(d,t.ctx.currentTime):m._node&&!m._muted&&(m._node.volume=d*t.volume()),o._emit("volume",m._id))}else return m=p?o._soundById(p):o._sounds[0],m?m._volume:0;return o},fade:function(o,h,d,p){var _=this;if(_._state!=="loaded"||_._playLock)return _._queue.push({event:"fade",action:function(){_.fade(o,h,d,p)}}),_;o=Math.min(Math.max(0,parseFloat(o)),1),h=Math.min(Math.max(0,parseFloat(h)),1),d=parseFloat(d),_.volume(o,p);for(var g=_._getSoundIds(p),m=0;m<g.length;m++){var x=_._soundById(g[m]);if(x){if(p||_._stopFade(g[m]),_._webAudio&&!x._muted){var M=t.ctx.currentTime,S=M+d/1e3;x._volume=o,x._node.gain.setValueAtTime(o,M),x._node.gain.linearRampToValueAtTime(h,S)}_._startFadeInterval(x,o,h,d,g[m],typeof p>"u")}}return _},_startFadeInterval:function(o,h,d,p,_,g){var m=this,x=h,M=d-h,S=Math.abs(M/.01),E=Math.max(4,S>0?p/S:p),T=Date.now();o._fadeTo=d,o._interval=setInterval(function(){var P=(Date.now()-T)/p;T=Date.now(),x+=M*P,x=Math.round(x*100)/100,M<0?x=Math.max(d,x):x=Math.min(d,x),m._webAudio?o._volume=x:m.volume(x,o._id,!0),g&&(m._volume=x),(d<h&&x<=d||d>h&&x>=d)&&(clearInterval(o._interval),o._interval=null,o._fadeTo=null,m.volume(d,o._id),m._emit("fade",o._id))},E)},_stopFade:function(o){var h=this,d=h._soundById(o);return d&&d._interval&&(h._webAudio&&d._node.gain.cancelScheduledValues(t.ctx.currentTime),clearInterval(d._interval),d._interval=null,h.volume(d._fadeTo,o),d._fadeTo=null,h._emit("fade",o)),h},loop:function(){var o=this,h=arguments,d,p,_;if(h.length===0)return o._loop;if(h.length===1)if(typeof h[0]=="boolean")d=h[0],o._loop=d;else return _=o._soundById(parseInt(h[0],10)),_?_._loop:!1;else h.length===2&&(d=h[0],p=parseInt(h[1],10));for(var g=o._getSoundIds(p),m=0;m<g.length;m++)_=o._soundById(g[m]),_&&(_._loop=d,o._webAudio&&_._node&&_._node.bufferSource&&(_._node.bufferSource.loop=d,d&&(_._node.bufferSource.loopStart=_._start||0,_._node.bufferSource.loopEnd=_._stop,o.playing(g[m])&&(o.pause(g[m],!0),o.play(g[m],!0)))));return o},rate:function(){var o=this,h=arguments,d,p;if(h.length===0)p=o._sounds[0]._id;else if(h.length===1){var _=o._getSoundIds(),g=_.indexOf(h[0]);g>=0?p=parseInt(h[0],10):d=parseFloat(h[0])}else h.length===2&&(d=parseFloat(h[0]),p=parseInt(h[1],10));var m;if(typeof d=="number"){if(o._state!=="loaded"||o._playLock)return o._queue.push({event:"rate",action:function(){o.rate.apply(o,h)}}),o;typeof p>"u"&&(o._rate=d),p=o._getSoundIds(p);for(var x=0;x<p.length;x++)if(m=o._soundById(p[x]),m){o.playing(p[x])&&(m._rateSeek=o.seek(p[x]),m._playStart=o._webAudio?t.ctx.currentTime:m._playStart),m._rate=d,o._webAudio&&m._node&&m._node.bufferSource?m._node.bufferSource.playbackRate.setValueAtTime(d,t.ctx.currentTime):m._node&&(m._node.playbackRate=d);var M=o.seek(p[x]),S=(o._sprite[m._sprite][0]+o._sprite[m._sprite][1])/1e3-M,E=S*1e3/Math.abs(m._rate);(o._endTimers[p[x]]||!m._paused)&&(o._clearTimer(p[x]),o._endTimers[p[x]]=setTimeout(o._ended.bind(o,m),E)),o._emit("rate",m._id)}}else return m=o._soundById(p),m?m._rate:o._rate;return o},seek:function(){var o=this,h=arguments,d,p;if(h.length===0)o._sounds.length&&(p=o._sounds[0]._id);else if(h.length===1){var _=o._getSoundIds(),g=_.indexOf(h[0]);g>=0?p=parseInt(h[0],10):o._sounds.length&&(p=o._sounds[0]._id,d=parseFloat(h[0]))}else h.length===2&&(d=parseFloat(h[0]),p=parseInt(h[1],10));if(typeof p>"u")return 0;if(typeof d=="number"&&(o._state!=="loaded"||o._playLock))return o._queue.push({event:"seek",action:function(){o.seek.apply(o,h)}}),o;var m=o._soundById(p);if(m)if(typeof d=="number"&&d>=0){var x=o.playing(p);x&&o.pause(p,!0),m._seek=d,m._ended=!1,o._clearTimer(p),!o._webAudio&&m._node&&!isNaN(m._node.duration)&&(m._node.currentTime=d);var M=function(){x&&o.play(p,!0),o._emit("seek",p)};if(x&&!o._webAudio){var S=function(){o._playLock?setTimeout(S,0):M()};setTimeout(S,0)}else M()}else if(o._webAudio){var E=o.playing(p)?t.ctx.currentTime-m._playStart:0,T=m._rateSeek?m._rateSeek-m._seek:0;return m._seek+(T+E*Math.abs(m._rate))}else return m._node.currentTime;return o},playing:function(o){var h=this;if(typeof o=="number"){var d=h._soundById(o);return d?!d._paused:!1}for(var p=0;p<h._sounds.length;p++)if(!h._sounds[p]._paused)return!0;return!1},duration:function(o){var h=this,d=h._duration,p=h._soundById(o);return p&&(d=h._sprite[p._sprite][1]/1e3),d},state:function(){return this._state},unload:function(){for(var o=this,h=o._sounds,d=0;d<h.length;d++)h[d]._paused||o.stop(h[d]._id),o._webAudio||(o._clearSound(h[d]._node),h[d]._node.removeEventListener("error",h[d]._errorFn,!1),h[d]._node.removeEventListener(t._canPlayEvent,h[d]._loadFn,!1),h[d]._node.removeEventListener("ended",h[d]._endFn,!1),t._releaseHtml5Audio(h[d]._node)),delete h[d]._node,o._clearTimer(h[d]._id);var p=t._howls.indexOf(o);p>=0&&t._howls.splice(p,1);var _=!0;for(d=0;d<t._howls.length;d++)if(t._howls[d]._src===o._src||o._src.indexOf(t._howls[d]._src)>=0){_=!1;break}return s&&_&&delete s[o._src],t.noAudio=!1,o._state="unloaded",o._sounds=[],o=null,null},on:function(o,h,d,p){var _=this,g=_["_on"+o];return typeof h=="function"&&g.push(p?{id:d,fn:h,once:p}:{id:d,fn:h}),_},off:function(o,h,d){var p=this,_=p["_on"+o],g=0;if(typeof h=="number"&&(d=h,h=null),h||d)for(g=0;g<_.length;g++){var m=d===_[g].id;if(h===_[g].fn&&m||!h&&m){_.splice(g,1);break}}else if(o)p["_on"+o]=[];else{var x=Object.keys(p);for(g=0;g<x.length;g++)x[g].indexOf("_on")===0&&Array.isArray(p[x[g]])&&(p[x[g]]=[])}return p},once:function(o,h,d){var p=this;return p.on(o,h,d,1),p},_emit:function(o,h,d){for(var p=this,_=p["_on"+o],g=_.length-1;g>=0;g--)(!_[g].id||_[g].id===h||o==="load")&&(setTimeout((function(m){m.call(this,h,d)}).bind(p,_[g].fn),0),_[g].once&&p.off(o,_[g].fn,_[g].id));return p._loadQueue(o),p},_loadQueue:function(o){var h=this;if(h._queue.length>0){var d=h._queue[0];d.event===o&&(h._queue.shift(),h._loadQueue()),o||d.action()}return h},_ended:function(o){var h=this,d=o._sprite;if(!h._webAudio&&o._node&&!o._node.paused&&!o._node.ended&&o._node.currentTime<o._stop)return setTimeout(h._ended.bind(h,o),100),h;var p=!!(o._loop||h._sprite[d][2]);if(h._emit("end",o._id),!h._webAudio&&p&&h.stop(o._id,!0).play(o._id),h._webAudio&&p){h._emit("play",o._id),o._seek=o._start||0,o._rateSeek=0,o._playStart=t.ctx.currentTime;var _=(o._stop-o._start)*1e3/Math.abs(o._rate);h._endTimers[o._id]=setTimeout(h._ended.bind(h,o),_)}return h._webAudio&&!p&&(o._paused=!0,o._ended=!0,o._seek=o._start||0,o._rateSeek=0,h._clearTimer(o._id),h._cleanBuffer(o._node),t._autoSuspend()),!h._webAudio&&!p&&h.stop(o._id,!0),h},_clearTimer:function(o){var h=this;if(h._endTimers[o]){if(typeof h._endTimers[o]!="function")clearTimeout(h._endTimers[o]);else{var d=h._soundById(o);d&&d._node&&d._node.removeEventListener("ended",h._endTimers[o],!1)}delete h._endTimers[o]}return h},_soundById:function(o){for(var h=this,d=0;d<h._sounds.length;d++)if(o===h._sounds[d]._id)return h._sounds[d];return null},_inactiveSound:function(){var o=this;o._drain();for(var h=0;h<o._sounds.length;h++)if(o._sounds[h]._ended)return o._sounds[h].reset();return new i(o)},_drain:function(){var o=this,h=o._pool,d=0,p=0;if(!(o._sounds.length<h)){for(p=0;p<o._sounds.length;p++)o._sounds[p]._ended&&d++;for(p=o._sounds.length-1;p>=0;p--){if(d<=h)return;o._sounds[p]._ended&&(o._webAudio&&o._sounds[p]._node&&o._sounds[p]._node.disconnect(0),o._sounds.splice(p,1),d--)}}},_getSoundIds:function(o){var h=this;if(typeof o>"u"){for(var d=[],p=0;p<h._sounds.length;p++)d.push(h._sounds[p]._id);return d}else return[o]},_refreshBuffer:function(o){var h=this;return o._node.bufferSource=t.ctx.createBufferSource(),o._node.bufferSource.buffer=s[h._src],o._panner?o._node.bufferSource.connect(o._panner):o._node.bufferSource.connect(o._node),o._node.bufferSource.loop=o._loop,o._loop&&(o._node.bufferSource.loopStart=o._start||0,o._node.bufferSource.loopEnd=o._stop||0),o._node.bufferSource.playbackRate.setValueAtTime(o._rate,t.ctx.currentTime),h},_cleanBuffer:function(o){var h=this,d=t._navigator&&t._navigator.vendor.indexOf("Apple")>=0;if(!o.bufferSource)return h;if(t._scratchBuffer&&o.bufferSource&&(o.bufferSource.onended=null,o.bufferSource.disconnect(0),d))try{o.bufferSource.buffer=t._scratchBuffer}catch{}return o.bufferSource=null,h},_clearSound:function(o){var h=/MSIE |Trident\//.test(t._navigator&&t._navigator.userAgent);h||(o.src="data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA")}};var i=function(o){this._parent=o,this.init()};i.prototype={init:function(){var o=this,h=o._parent;return o._muted=h._muted,o._loop=h._loop,o._volume=h._volume,o._rate=h._rate,o._seek=0,o._paused=!0,o._ended=!0,o._sprite="__default",o._id=++t._counter,h._sounds.push(o),o.create(),o},create:function(){var o=this,h=o._parent,d=t._muted||o._muted||o._parent._muted?0:o._volume;return h._webAudio?(o._node=typeof t.ctx.createGain>"u"?t.ctx.createGainNode():t.ctx.createGain(),o._node.gain.setValueAtTime(d,t.ctx.currentTime),o._node.paused=!0,o._node.connect(t.masterGain)):t.noAudio||(o._node=t._obtainHtml5Audio(),o._errorFn=o._errorListener.bind(o),o._node.addEventListener("error",o._errorFn,!1),o._loadFn=o._loadListener.bind(o),o._node.addEventListener(t._canPlayEvent,o._loadFn,!1),o._endFn=o._endListener.bind(o),o._node.addEventListener("ended",o._endFn,!1),o._node.src=h._src,o._node.preload=h._preload===!0?"auto":h._preload,o._node.volume=d*t.volume(),o._node.load()),o},reset:function(){var o=this,h=o._parent;return o._muted=h._muted,o._loop=h._loop,o._volume=h._volume,o._rate=h._rate,o._seek=0,o._rateSeek=0,o._paused=!0,o._ended=!0,o._sprite="__default",o._id=++t._counter,o},_errorListener:function(){var o=this;o._parent._emit("loaderror",o._id,o._node.error?o._node.error.code:0),o._node.removeEventListener("error",o._errorFn,!1)},_loadListener:function(){var o=this,h=o._parent;h._duration=Math.ceil(o._node.duration*10)/10,Object.keys(h._sprite).length===0&&(h._sprite={__default:[0,h._duration*1e3]}),h._state!=="loaded"&&(h._state="loaded",h._emit("load"),h._loadQueue()),o._node.removeEventListener(t._canPlayEvent,o._loadFn,!1)},_endListener:function(){var o=this,h=o._parent;h._duration===1/0&&(h._duration=Math.ceil(o._node.duration*10)/10,h._sprite.__default[1]===1/0&&(h._sprite.__default[1]=h._duration*1e3),h._ended(o)),o._node.removeEventListener("ended",o._endFn,!1)}};var s={},a=function(o){var h=o._src;if(s[h]){o._duration=s[h].duration,u(o);return}if(/^data:[^;]+;base64,/.test(h)){for(var d=atob(h.split(",")[1]),p=new Uint8Array(d.length),_=0;_<d.length;++_)p[_]=d.charCodeAt(_);c(p.buffer,o)}else{var g=new XMLHttpRequest;g.open(o._xhr.method,h,!0),g.withCredentials=o._xhr.withCredentials,g.responseType="arraybuffer",o._xhr.headers&&Object.keys(o._xhr.headers).forEach(function(m){g.setRequestHeader(m,o._xhr.headers[m])}),g.onload=function(){var m=(g.status+"")[0];if(m!=="0"&&m!=="2"&&m!=="3"){o._emit("loaderror",null,"Failed loading audio file with status: "+g.status+".");return}c(g.response,o)},g.onerror=function(){o._webAudio&&(o._html5=!0,o._webAudio=!1,o._sounds=[],delete s[h],o.load())},l(g)}},l=function(o){try{o.send()}catch{o.onerror()}},c=function(o,h){var d=function(){h._emit("loaderror",null,"Decoding audio data failed.")},p=function(_){_&&h._sounds.length>0?(s[h._src]=_,u(h,_)):d()};typeof Promise<"u"&&t.ctx.decodeAudioData.length===1?t.ctx.decodeAudioData(o).then(p).catch(d):t.ctx.decodeAudioData(o,p,d)},u=function(o,h){h&&!o._duration&&(o._duration=h.duration),Object.keys(o._sprite).length===0&&(o._sprite={__default:[0,o._duration*1e3]}),o._state!=="loaded"&&(o._state="loaded",o._emit("load"),o._loadQueue())},f=function(){if(t.usingWebAudio){try{typeof AudioContext<"u"?t.ctx=new AudioContext:typeof webkitAudioContext<"u"?t.ctx=new webkitAudioContext:t.usingWebAudio=!1}catch{t.usingWebAudio=!1}t.ctx||(t.usingWebAudio=!1);var o=/iP(hone|od|ad)/.test(t._navigator&&t._navigator.platform),h=t._navigator&&t._navigator.appVersion.match(/OS (\d+)_(\d+)_?(\d+)?/),d=h?parseInt(h[1],10):null;if(o&&d&&d<9){var p=/safari/.test(t._navigator&&t._navigator.userAgent.toLowerCase());t._navigator&&!p&&(t.usingWebAudio=!1)}t.usingWebAudio&&(t.masterGain=typeof t.ctx.createGain>"u"?t.ctx.createGainNode():t.ctx.createGain(),t.masterGain.gain.setValueAtTime(t._muted?0:t._volume,t.ctx.currentTime),t.masterGain.connect(t.ctx.destination)),t._setup()}};r.Howler=t,r.Howl=n,typeof Rs<"u"?(Rs.HowlerGlobal=e,Rs.Howler=t,Rs.Howl=n,Rs.Sound=i):typeof window<"u"&&(window.HowlerGlobal=e,window.Howler=t,window.Howl=n,window.Sound=i)})();(function(){HowlerGlobal.prototype._pos=[0,0,0],HowlerGlobal.prototype._orientation=[0,0,-1,0,1,0],HowlerGlobal.prototype.stereo=function(t){var n=this;if(!n.ctx||!n.ctx.listener)return n;for(var i=n._howls.length-1;i>=0;i--)n._howls[i].stereo(t);return n},HowlerGlobal.prototype.pos=function(t,n,i){var s=this;if(!s.ctx||!s.ctx.listener)return s;if(n=typeof n!="number"?s._pos[1]:n,i=typeof i!="number"?s._pos[2]:i,typeof t=="number")s._pos=[t,n,i],typeof s.ctx.listener.positionX<"u"?(s.ctx.listener.positionX.setTargetAtTime(s._pos[0],Howler.ctx.currentTime,.1),s.ctx.listener.positionY.setTargetAtTime(s._pos[1],Howler.ctx.currentTime,.1),s.ctx.listener.positionZ.setTargetAtTime(s._pos[2],Howler.ctx.currentTime,.1)):s.ctx.listener.setPosition(s._pos[0],s._pos[1],s._pos[2]);else return s._pos;return s},HowlerGlobal.prototype.orientation=function(t,n,i,s,a,l){var c=this;if(!c.ctx||!c.ctx.listener)return c;var u=c._orientation;if(n=typeof n!="number"?u[1]:n,i=typeof i!="number"?u[2]:i,s=typeof s!="number"?u[3]:s,a=typeof a!="number"?u[4]:a,l=typeof l!="number"?u[5]:l,typeof t=="number")c._orientation=[t,n,i,s,a,l],typeof c.ctx.listener.forwardX<"u"?(c.ctx.listener.forwardX.setTargetAtTime(t,Howler.ctx.currentTime,.1),c.ctx.listener.forwardY.setTargetAtTime(n,Howler.ctx.currentTime,.1),c.ctx.listener.forwardZ.setTargetAtTime(i,Howler.ctx.currentTime,.1),c.ctx.listener.upX.setTargetAtTime(s,Howler.ctx.currentTime,.1),c.ctx.listener.upY.setTargetAtTime(a,Howler.ctx.currentTime,.1),c.ctx.listener.upZ.setTargetAtTime(l,Howler.ctx.currentTime,.1)):c.ctx.listener.setOrientation(t,n,i,s,a,l);else return u;return c},Howl.prototype.init=(function(t){return function(n){var i=this;return i._orientation=n.orientation||[1,0,0],i._stereo=n.stereo||null,i._pos=n.pos||null,i._pannerAttr={coneInnerAngle:typeof n.coneInnerAngle<"u"?n.coneInnerAngle:360,coneOuterAngle:typeof n.coneOuterAngle<"u"?n.coneOuterAngle:360,coneOuterGain:typeof n.coneOuterGain<"u"?n.coneOuterGain:0,distanceModel:typeof n.distanceModel<"u"?n.distanceModel:"inverse",maxDistance:typeof n.maxDistance<"u"?n.maxDistance:1e4,panningModel:typeof n.panningModel<"u"?n.panningModel:"HRTF",refDistance:typeof n.refDistance<"u"?n.refDistance:1,rolloffFactor:typeof n.rolloffFactor<"u"?n.rolloffFactor:1},i._onstereo=n.onstereo?[{fn:n.onstereo}]:[],i._onpos=n.onpos?[{fn:n.onpos}]:[],i._onorientation=n.onorientation?[{fn:n.onorientation}]:[],t.call(this,n)}})(Howl.prototype.init),Howl.prototype.stereo=function(t,n){var i=this;if(!i._webAudio)return i;if(i._state!=="loaded")return i._queue.push({event:"stereo",action:function(){i.stereo(t,n)}}),i;var s=typeof Howler.ctx.createStereoPanner>"u"?"spatial":"stereo";if(typeof n>"u")if(typeof t=="number")i._stereo=t,i._pos=[t,0,0];else return i._stereo;for(var a=i._getSoundIds(n),l=0;l<a.length;l++){var c=i._soundById(a[l]);if(c)if(typeof t=="number")c._stereo=t,c._pos=[t,0,0],c._node&&(c._pannerAttr.panningModel="equalpower",(!c._panner||!c._panner.pan)&&e(c,s),s==="spatial"?typeof c._panner.positionX<"u"?(c._panner.positionX.setValueAtTime(t,Howler.ctx.currentTime),c._panner.positionY.setValueAtTime(0,Howler.ctx.currentTime),c._panner.positionZ.setValueAtTime(0,Howler.ctx.currentTime)):c._panner.setPosition(t,0,0):c._panner.pan.setValueAtTime(t,Howler.ctx.currentTime)),i._emit("stereo",c._id);else return c._stereo}return i},Howl.prototype.pos=function(t,n,i,s){var a=this;if(!a._webAudio)return a;if(a._state!=="loaded")return a._queue.push({event:"pos",action:function(){a.pos(t,n,i,s)}}),a;if(n=typeof n!="number"?0:n,i=typeof i!="number"?-.5:i,typeof s>"u")if(typeof t=="number")a._pos=[t,n,i];else return a._pos;for(var l=a._getSoundIds(s),c=0;c<l.length;c++){var u=a._soundById(l[c]);if(u)if(typeof t=="number")u._pos=[t,n,i],u._node&&((!u._panner||u._panner.pan)&&e(u,"spatial"),typeof u._panner.positionX<"u"?(u._panner.positionX.setValueAtTime(t,Howler.ctx.currentTime),u._panner.positionY.setValueAtTime(n,Howler.ctx.currentTime),u._panner.positionZ.setValueAtTime(i,Howler.ctx.currentTime)):u._panner.setPosition(t,n,i)),a._emit("pos",u._id);else return u._pos}return a},Howl.prototype.orientation=function(t,n,i,s){var a=this;if(!a._webAudio)return a;if(a._state!=="loaded")return a._queue.push({event:"orientation",action:function(){a.orientation(t,n,i,s)}}),a;if(n=typeof n!="number"?a._orientation[1]:n,i=typeof i!="number"?a._orientation[2]:i,typeof s>"u")if(typeof t=="number")a._orientation=[t,n,i];else return a._orientation;for(var l=a._getSoundIds(s),c=0;c<l.length;c++){var u=a._soundById(l[c]);if(u)if(typeof t=="number")u._orientation=[t,n,i],u._node&&(u._panner||(u._pos||(u._pos=a._pos||[0,0,-.5]),e(u,"spatial")),typeof u._panner.orientationX<"u"?(u._panner.orientationX.setValueAtTime(t,Howler.ctx.currentTime),u._panner.orientationY.setValueAtTime(n,Howler.ctx.currentTime),u._panner.orientationZ.setValueAtTime(i,Howler.ctx.currentTime)):u._panner.setOrientation(t,n,i)),a._emit("orientation",u._id);else return u._orientation}return a},Howl.prototype.pannerAttr=function(){var t=this,n=arguments,i,s,a;if(!t._webAudio)return t;if(n.length===0)return t._pannerAttr;if(n.length===1)if(typeof n[0]=="object")i=n[0],typeof s>"u"&&(i.pannerAttr||(i.pannerAttr={coneInnerAngle:i.coneInnerAngle,coneOuterAngle:i.coneOuterAngle,coneOuterGain:i.coneOuterGain,distanceModel:i.distanceModel,maxDistance:i.maxDistance,refDistance:i.refDistance,rolloffFactor:i.rolloffFactor,panningModel:i.panningModel}),t._pannerAttr={coneInnerAngle:typeof i.pannerAttr.coneInnerAngle<"u"?i.pannerAttr.coneInnerAngle:t._coneInnerAngle,coneOuterAngle:typeof i.pannerAttr.coneOuterAngle<"u"?i.pannerAttr.coneOuterAngle:t._coneOuterAngle,coneOuterGain:typeof i.pannerAttr.coneOuterGain<"u"?i.pannerAttr.coneOuterGain:t._coneOuterGain,distanceModel:typeof i.pannerAttr.distanceModel<"u"?i.pannerAttr.distanceModel:t._distanceModel,maxDistance:typeof i.pannerAttr.maxDistance<"u"?i.pannerAttr.maxDistance:t._maxDistance,refDistance:typeof i.pannerAttr.refDistance<"u"?i.pannerAttr.refDistance:t._refDistance,rolloffFactor:typeof i.pannerAttr.rolloffFactor<"u"?i.pannerAttr.rolloffFactor:t._rolloffFactor,panningModel:typeof i.pannerAttr.panningModel<"u"?i.pannerAttr.panningModel:t._panningModel});else return a=t._soundById(parseInt(n[0],10)),a?a._pannerAttr:t._pannerAttr;else n.length===2&&(i=n[0],s=parseInt(n[1],10));for(var l=t._getSoundIds(s),c=0;c<l.length;c++)if(a=t._soundById(l[c]),a){var u=a._pannerAttr;u={coneInnerAngle:typeof i.coneInnerAngle<"u"?i.coneInnerAngle:u.coneInnerAngle,coneOuterAngle:typeof i.coneOuterAngle<"u"?i.coneOuterAngle:u.coneOuterAngle,coneOuterGain:typeof i.coneOuterGain<"u"?i.coneOuterGain:u.coneOuterGain,distanceModel:typeof i.distanceModel<"u"?i.distanceModel:u.distanceModel,maxDistance:typeof i.maxDistance<"u"?i.maxDistance:u.maxDistance,refDistance:typeof i.refDistance<"u"?i.refDistance:u.refDistance,rolloffFactor:typeof i.rolloffFactor<"u"?i.rolloffFactor:u.rolloffFactor,panningModel:typeof i.panningModel<"u"?i.panningModel:u.panningModel};var f=a._panner;f||(a._pos||(a._pos=t._pos||[0,0,-.5]),e(a,"spatial"),f=a._panner),f.coneInnerAngle=u.coneInnerAngle,f.coneOuterAngle=u.coneOuterAngle,f.coneOuterGain=u.coneOuterGain,f.distanceModel=u.distanceModel,f.maxDistance=u.maxDistance,f.refDistance=u.refDistance,f.rolloffFactor=u.rolloffFactor,f.panningModel=u.panningModel}return t},Sound.prototype.init=(function(t){return function(){var n=this,i=n._parent;n._orientation=i._orientation,n._stereo=i._stereo,n._pos=i._pos,n._pannerAttr=i._pannerAttr,t.call(this),n._stereo?i.stereo(n._stereo):n._pos&&i.pos(n._pos[0],n._pos[1],n._pos[2],n._id)}})(Sound.prototype.init),Sound.prototype.reset=(function(t){return function(){var n=this,i=n._parent;return n._orientation=i._orientation,n._stereo=i._stereo,n._pos=i._pos,n._pannerAttr=i._pannerAttr,n._stereo?i.stereo(n._stereo):n._pos?i.pos(n._pos[0],n._pos[1],n._pos[2],n._id):n._panner&&(n._panner.disconnect(0),n._panner=void 0,i._refreshBuffer(n)),t.call(this)}})(Sound.prototype.reset);var e=function(t,n){n=n||"spatial",n==="spatial"?(t._panner=Howler.ctx.createPanner(),t._panner.coneInnerAngle=t._pannerAttr.coneInnerAngle,t._panner.coneOuterAngle=t._pannerAttr.coneOuterAngle,t._panner.coneOuterGain=t._pannerAttr.coneOuterGain,t._panner.distanceModel=t._pannerAttr.distanceModel,t._panner.maxDistance=t._pannerAttr.maxDistance,t._panner.refDistance=t._pannerAttr.refDistance,t._panner.rolloffFactor=t._pannerAttr.rolloffFactor,t._panner.panningModel=t._pannerAttr.panningModel,typeof t._panner.positionX<"u"?(t._panner.positionX.setValueAtTime(t._pos[0],Howler.ctx.currentTime),t._panner.positionY.setValueAtTime(t._pos[1],Howler.ctx.currentTime),t._panner.positionZ.setValueAtTime(t._pos[2],Howler.ctx.currentTime)):t._panner.setPosition(t._pos[0],t._pos[1],t._pos[2]),typeof t._panner.orientationX<"u"?(t._panner.orientationX.setValueAtTime(t._orientation[0],Howler.ctx.currentTime),t._panner.orientationY.setValueAtTime(t._orientation[1],Howler.ctx.currentTime),t._panner.orientationZ.setValueAtTime(t._orientation[2],Howler.ctx.currentTime)):t._panner.setOrientation(t._orientation[0],t._orientation[1],t._orientation[2])):(t._panner=Howler.ctx.createStereoPanner(),t._panner.pan.setValueAtTime(t._stereo,Howler.ctx.currentTime)),t._panner.connect(t._node),t._paused||t._parent.pause(t._id,!0).play(t._id,!0)}})()})(qa)),qa}var Th=Ax();class Rx{constructor(){this.context=null,this.master=null,this.engineOsc=null,this.engineSubOsc=null,this.enginePulseOsc=null,this.engineGain=null,this.engineSubGain=null,this.enginePulseGain=null,this.engineNoise=null,this.engineNoiseGain=null,this.engineFilter=null,this.engineSubFilter=null,this.windOsc=null,this.windGain=null,this.muted=localStorage.getItem("portfolio-drive-muted")==="1"}async init(){if(this.context)return;const e=window.AudioContext||window.webkitAudioContext;if(!e)return;this.context=new e,this.master=this.context.createGain(),this.master.gain.value=this.muted?0:.35,this.master.connect(this.context.destination),this.engineOsc=this.context.createOscillator(),this.engineOsc.type="sawtooth",this.engineSubOsc=this.context.createOscillator(),this.engineSubOsc.type="square",this.enginePulseOsc=this.context.createOscillator(),this.enginePulseOsc.type="triangle",this.engineGain=this.context.createGain(),this.engineSubGain=this.context.createGain(),this.enginePulseGain=this.context.createGain(),this.engineNoiseGain=this.context.createGain(),this.engineGain.gain.value=1e-4,this.engineSubGain.gain.value=1e-4,this.enginePulseGain.gain.value=1e-4,this.engineNoiseGain.gain.value=1e-4,this.engineFilter=this.context.createBiquadFilter(),this.engineFilter.type="lowpass",this.engineFilter.frequency.value=340,this.engineFilter.Q.value=.85,this.engineSubFilter=this.context.createBiquadFilter(),this.engineSubFilter.type="lowpass",this.engineSubFilter.frequency.value=96;const t=this.context.createBiquadFilter();t.type="bandpass",t.frequency.value=68,t.Q.value=1.4;const n=this.context.createWaveShaper();n.curve=Px(58),n.oversample="2x",this.engineOsc.connect(this.engineFilter),this.engineFilter.connect(n),n.connect(this.engineGain),this.engineGain.connect(this.master),this.engineSubOsc.connect(this.engineSubFilter),this.engineSubFilter.connect(this.engineSubGain),this.engineSubGain.connect(this.master),this.enginePulseOsc.connect(t),t.connect(this.enginePulseGain),this.enginePulseGain.connect(this.master),this.engineNoise=this.context.createBufferSource(),this.engineNoise.buffer=Eh(this.context),this.engineNoise.loop=!0;const i=this.context.createBiquadFilter();i.type="bandpass",i.frequency.value=290,i.Q.value=.85,this.engineNoise.connect(i),i.connect(this.engineNoiseGain),this.engineNoiseGain.connect(this.master),this.engineOsc.start(),this.engineSubOsc.start(),this.enginePulseOsc.start(),this.engineNoise.start(),this.windOsc=this.context.createOscillator(),this.windOsc.type="triangle",this.windGain=this.context.createGain(),this.windGain.gain.value=.012;const s=this.context.createBiquadFilter();s.type="highpass",s.frequency.value=180,this.windOsc.connect(s),s.connect(this.windGain),this.windGain.connect(this.master),this.windOsc.frequency.value=84,this.windOsc.start()}resume(){this.init(),Th.Howler.mute(this.muted),this.context?.state==="suspended"&&this.context.resume()}toggleMute(){return this.muted=!this.muted,localStorage.setItem("portfolio-drive-muted",this.muted?"1":"0"),Th.Howler.mute(this.muted),this.master&&this.master.gain.setTargetAtTime(this.muted?0:.35,this.context.currentTime,.04),this.muted}click(e=520){if(!this.context||this.muted)return;const t=this.context.createOscillator(),n=this.context.createGain();t.type="triangle",t.frequency.value=e,n.gain.value=.001,t.connect(n),n.connect(this.master),n.gain.setValueAtTime(.001,this.context.currentTime),n.gain.exponentialRampToValueAtTime(.08,this.context.currentTime+.01),n.gain.exponentialRampToValueAtTime(.001,this.context.currentTime+.15),t.start(),t.stop(this.context.currentTime+.17)}impact(e=1){if(!this.context||this.muted)return;const t=this.context.createOscillator(),n=this.context.createGain();t.type="square",t.frequency.value=90+Math.random()*30,n.gain.value=Math.min(.1,.03*e),t.connect(n),n.connect(this.master),n.gain.exponentialRampToValueAtTime(.001,this.context.currentTime+.12),t.start(),t.stop(this.context.currentTime+.14)}boostBurst(e=1){if(!this.context||this.muted)return;const t=Math.min(1.4,Math.max(.45,e));this.sweep(180,1160+t*140,.22,.032+t*.018),this.playNoiseBurst({duration:.18,gainValue:.032+t*.018,filterType:"highpass",filterFrequency:420})}burnout(e=1){if(!this.context||this.muted)return;const t=Math.min(1.5,Math.max(.45,e));this.sweep(70,210+t*90,.28,.028+t*.02),this.playNoiseBurst({duration:.34,gainValue:.036+t*.03,filterType:"bandpass",filterFrequency:170+t*90,q:.8})}wheelie(e=1){if(!this.context||this.muted)return;const t=Math.min(1.4,Math.max(.45,e));this.sweep(260,680+t*160,.24,.026+t*.015)}tireSqueal(e=1){if(!this.context||this.muted)return;const t=Math.min(1.25,Math.max(.35,e)),n=this.context.createOscillator(),i=this.context.createGain(),s=this.context.createBiquadFilter();n.type="sawtooth",s.type="bandpass",s.frequency.value=1240+t*520,s.Q.value=4.5,n.frequency.setValueAtTime(760+t*180,this.context.currentTime),n.frequency.exponentialRampToValueAtTime(1120+t*320,this.context.currentTime+.06),n.frequency.exponentialRampToValueAtTime(640+t*160,this.context.currentTime+.24),i.gain.setValueAtTime(.001,this.context.currentTime),i.gain.exponentialRampToValueAtTime(.026+t*.026,this.context.currentTime+.018),i.gain.exponentialRampToValueAtTime(.001,this.context.currentTime+.28),n.connect(s),s.connect(i),i.connect(this.master),n.start(),n.stop(this.context.currentTime+.3)}surfaceRumble(e="road",t=0){if(!this.context||this.muted)return;const n=Math.min(1,Math.abs(t)/32),i={"avenue-road":{frequency:230,gain:.016,duration:.13},"plaza-road":{frequency:260,gain:.022,duration:.16},"security-road":{frequency:320,gain:.02,duration:.15},"stunt-road":{frequency:190,gain:.024,duration:.17},"dirt-road":{frequency:145,gain:.034,duration:.24},"bridge-road":{frequency:290,gain:.024,duration:.18},grass:{frequency:180,gain:.026,duration:.2},sand:{frequency:130,gain:.032,duration:.26},shore:{frequency:240,gain:.034,duration:.22},water:{frequency:300,gain:.04,duration:.28},road:{frequency:210,gain:.018,duration:.14}}[e]||{frequency:190,gain:.02,duration:.16};this.playNoiseBurst({duration:i.duration,gainValue:i.gain*(.6+n*.8),filterType:e==="water"||e==="shore"?"lowpass":"bandpass",filterFrequency:i.frequency+n*120,q:e==="sand"?.65:1.1})}zoneStinger(e={}){if(!this.context||this.muted)return;const t=Cx(e.id||e.name||"zone");this.sweep(t*.62,t*1.34,.26,.032);const n=this.context.createOscillator(),i=this.context.createGain(),s=this.context.createBiquadFilter();n.type="triangle",s.type="lowpass",s.frequency.value=t*2.4,n.frequency.setValueAtTime(t*1.5,this.context.currentTime),n.frequency.exponentialRampToValueAtTime(t*.92,this.context.currentTime+.18),i.gain.setValueAtTime(.001,this.context.currentTime),i.gain.exponentialRampToValueAtTime(.048,this.context.currentTime+.025),i.gain.exponentialRampToValueAtTime(.001,this.context.currentTime+.2),n.connect(s),s.connect(i),i.connect(this.master),n.start(),n.stop(this.context.currentTime+.22)}sweep(e=220,t=880,n=.32,i=.06){if(!this.context||this.muted)return;const s=this.context.createOscillator(),a=this.context.createGain(),l=this.context.createBiquadFilter();s.type="sawtooth",l.type="bandpass",l.frequency.value=Math.max(e,t),l.Q.value=2.2,s.frequency.setValueAtTime(e,this.context.currentTime),s.frequency.exponentialRampToValueAtTime(Math.max(1,t),this.context.currentTime+n),a.gain.setValueAtTime(.001,this.context.currentTime),a.gain.exponentialRampToValueAtTime(i,this.context.currentTime+.035),a.gain.exponentialRampToValueAtTime(.001,this.context.currentTime+n),s.connect(l),l.connect(a),a.connect(this.master),s.start(),s.stop(this.context.currentTime+n+.02)}playNoiseBurst({duration:e=.2,gainValue:t=.04,filterType:n="bandpass",filterFrequency:i=260,q:s=1.2}={}){if(!this.context||this.muted)return;const a=this.context.createBufferSource(),l=this.context.createBiquadFilter(),c=this.context.createGain();a.buffer=Eh(this.context,Math.max(.08,e)),l.type=n,l.frequency.value=i,l.Q.value=s,c.gain.setValueAtTime(.001,this.context.currentTime),c.gain.exponentialRampToValueAtTime(t,this.context.currentTime+.018),c.gain.exponentialRampToValueAtTime(.001,this.context.currentTime+e),a.connect(l),l.connect(c),c.connect(this.master),a.start(),a.stop(this.context.currentTime+e+.02)}update(e,t={}){if(!this.context||!this.engineOsc||!this.engineGain)return;const n=Math.min(1,Math.abs(e)/70),i=Math.min(1,Math.abs(t.throttle??0)),s=t.boost?1:0,a=t.burnout?1:0,l=t.wheelie?1:0,c=t.slip??0,u=t.surface||"road",f=["grass","sand","shore","dirt-road"].includes(u)?1:0,o=["avenue-road","plaza-road","security-road","stunt-road","bridge-road"].includes(u)?1:0,h=u==="water"?1:0,d=Math.sin(this.context.currentTime*(18+n*28))*(2+n*5);this.engineOsc.frequency.setTargetAtTime(38+n*176+i*56+s*38+a*58+l*18+d,this.context.currentTime,.055),this.engineGain.gain.setTargetAtTime(this.muted?0:.04+n*.095+i*.034+s*.026+a*.04,this.context.currentTime,.075),this.engineFilter?.frequency.setTargetAtTime(220+n*760+i*230+s*280+a*240,this.context.currentTime,.12),this.engineSubOsc&&this.engineSubGain&&(this.engineSubOsc.frequency.setTargetAtTime(23+n*52+i*10+a*7,this.context.currentTime,.08),this.engineSubGain.gain.setTargetAtTime(this.muted?0:.027+n*.05+i*.018+a*.022,this.context.currentTime,.12)),this.enginePulseOsc&&this.enginePulseGain&&(this.enginePulseOsc.frequency.setTargetAtTime(15+n*35+s*16+a*12,this.context.currentTime,.1),this.enginePulseGain.gain.setTargetAtTime(this.muted?0:.013+n*.028+s*.018+a*.018,this.context.currentTime,.1)),this.engineNoiseGain&&this.engineNoiseGain.gain.setTargetAtTime(this.muted?0:.006+n*.019+c*.09+s*.026+a*.07+f*n*.026+o*n*.011+h*.035,this.context.currentTime,.08),this.windGain&&this.windGain.gain.setTargetAtTime(this.muted?0:.008+n*.025,this.context.currentTime,.2)}}function Cx(r){let e=0;for(let t=0;t<r.length;t+=1)e=(e*31+r.charCodeAt(t))%997;return 260+e%8*48}function Px(r){const t=new Float32Array(44100),n=Math.PI/180;for(let i=0;i<44100;i+=1){const s=i*2/44100-1;t[i]=(3+r)*s*20*n/(Math.PI+r*Math.abs(s))}return t}function Eh(r,e=2){const t=Math.max(1,Math.floor(r.sampleRate*e)),n=r.createBuffer(1,t,r.sampleRate),i=n.getChannelData(0);let s=0;for(let a=0;a<t;a+=1){const l=Math.random()*2-1;s=s*.92+l*.08,i[a]=s*.55}return n}const sn=190,Hr=24,Ix=[{id:"coastal-loop",label:"Outer Loop",hierarchy:"avenue",closed:!0,width:4.4,shoulder:1.05,color:"#24342c",points:[[0,-110],[56,-100],[98,-64],[114,-10],[104,46],[70,92],[18,116],[-52,104],[-100,58],[-116,-8],[-94,-58],[-52,-98]]},{id:"campus-boulevard",label:"Campus Boulevard",hierarchy:"plaza",width:4,shoulder:.85,color:"#2f3f38",points:[[0,-110],[-18,-82],[-42,-48],[-68,-12],[-100,58]]},{id:"security-spur",label:"Security Spur",hierarchy:"security",width:4,shoulder:.8,color:"#163a42",points:[[-68,-12],[-82,-34],[-94,-58]]},{id:"farm-service",label:"Farm Service",hierarchy:"dirt",width:3.6,shoulder:.8,color:"#7a5a37",points:[[-52,-98],[-38,-124]]}],il=[{id:"landing",name:"Start",position:[6,0,-103.7],radius:9,color:"#7cffb2",lines:[],achievement:"first_stop",actions:[{label:"Portfolio",href:"../index.html"},{label:"Projects",href:"../projects.html"}]},{id:"education",name:"Education",position:[-74,0,58],radius:11,color:"#9ccfff",achievement:"education_library",actions:[{label:"CV page",href:"../cv.html"}]},{id:"security",name:"Security",position:[-57,0,-52],radius:10,color:"#68d8ff",achievement:"security_lab",actions:[{label:"Cyber Sentinel",href:"../cyber-sentinel.html"},{label:"Kali Box",href:"../kali/"},{label:"CV page",href:"../cv.html"}]},{id:"projects",name:"Projects",position:[95.1,0,-33],radius:10,color:"#ffcc66",achievement:"projects_foundry",projectGallery:!0,actions:[{label:"Projects page",href:"../projects.html"},{label:"Repository",href:"https://github.com/Abdullah-Mehtab/Abdullah-Mehtab.github.io"}]},{id:"career",name:"Career",position:[62,0,-73],radius:10,color:"#b6a0ff",achievement:"career_office",actions:[{label:"CV page",href:"../cv.html"},{label:"Master CV (PDF)",href:"../Abdullah-Mehtab-Master-CV.pdf"},{label:"Cyber CV (PDF)",href:"../Abdullah-Mehtab-Cyber-CV.pdf"}]},{id:"awards",name:"Awards",position:[-7,0,96],radius:10,color:"#ffdf8a",achievement:"awards_tower",actions:[{label:"CV page",href:"../cv.html"}]},{id:"todo",name:"Never-Ending List",position:[-93,0,5.2],radius:10,color:"#d8ff92",achievement:"todo_board",lines:[],actions:[{label:"Open the list",href:"../todo.html"}]},{id:"circuit",name:"Circuit",position:[61.3,0,79.8],radius:10,color:"#ff9b6d",achievement:"circuit_gate",startsCircuit:!0,lines:["A timed lap of the island loop. Follow the markers round and come back here."]},{id:"contact",name:"Contact",position:[127,0,13],radius:9,color:"#78b7ff",lines:[],achievement:"contact_port",actions:[{label:"GitHub",href:"https://github.com/Abdullah-Mehtab"},{label:"LinkedIn",href:"https://linkedin.com/in/abdullah-mehtab"},{label:"Portfolio",href:"../index.html"},{label:"Email",href:"mailto:abdullahmehtab666@gmail.com"}]},{id:"potato",name:"Potato Farm",position:[-29.1,0,-123.3],radius:10,color:"#c79b56",achievement:"potato_farm",lines:["Press P here, or use the button, to grow one potato and add it to the counter."],potatoFarm:!0}],sl={landing:{respawn:{position:[0,1.08,-110],heading:.36},camera:[24,8,-136],target:[10,2,-98],fov:47}},Lx=[["first_stop","First Stop","Interact with the Start Hub."],["security_lab","Security Pass","Open the Security Lab."],["security_scan","Security Scan","Open the Security stop."],["projects_foundry","Project Heat","Open the Projects Foundry."],["cyber_sentinel","Sentinel Signal","Visit Cyber Sentinel Tower."],["career_office","Work Log","Open the Career Office."],["skills_terminal","Stack Trace","Open the Skills Terminal."],["education_library","Academic Archive","Open the Education Library."],["awards_tower","Trophy Case","Open the Awards Tower."],["cv_vault","Formal Mode","Open the CV Vault."],["todo_board","Still Building","Open the Todo Board."],["circuit_gate","Track Curious","Start the circuit gate."],["circuit_finish","Clean Circuit","Finish the island checkpoint circuit."],["contact_port","Signal Sent","Open the Contact Port."],["behind_build","Look Under The Hood","Open Behind The Build."],["potato_farm","Potato Patch","Visit the potato farm."],["potato_summon","Potato Summoner","Summon a blocky potato."],["boost","Boosted","Use boost while driving."],["jump","Suspension Check","Jump the car."],["distance_1km","One Kilometer","Drive at least 1 km."],["all_zones","Full Tour","Interact with every portfolio zone."]],wn=[[70,0,92],[18,0,116],[-52,0,104],[-100,0,58],[-116,0,-8],[-94,0,-58],[-52,0,-98],[0,0,-110],[56,0,-100],[98,0,-64],[114,0,-10],[104,0,46],[70,0,92]],Ah="portfolio-drive-achievements";class Dx{constructor(){this.definitions=Lx.map(([e,t,n])=>({id:e,title:t,description:n})),this.unlocked=new Set(this.read()),this.zoneUnlocks=new Set,this.distance=Number(localStorage.getItem("portfolio-drive-distance")||0),this.onUnlock=null}read(){try{const e=JSON.parse(localStorage.getItem(Ah)||"[]");return Array.isArray(e)?e:[]}catch{return[]}}save(){localStorage.setItem(Ah,JSON.stringify([...this.unlocked])),localStorage.setItem("portfolio-drive-distance",String(Math.round(this.distance)))}unlock(e){if(this.unlocked.has(e))return!1;this.unlocked.add(e),this.save();const t=this.definitions.find(n=>n.id===e);return this.onUnlock?.(t||{id:e,title:e,description:""}),!0}visitZone(e){if(!e?.achievement)return;this.zoneUnlocks.add(e.achievement),this.unlock(e.achievement),this.definitions.map(i=>i.id).filter(i=>!["boost","jump","potato_summon","distance_1km","all_zones"].includes(i)).every(i=>this.unlocked.has(i)||this.zoneUnlocks.has(i))&&this.unlock("all_zones")}addDistance(e){!Number.isFinite(e)||e<=0||(this.distance+=e,this.distance>=1e3&&this.unlock("distance_1km"),this.save())}reset(){this.unlocked.clear(),this.zoneUnlocks.clear(),this.distance=0,this.save()}getProgress(){return{unlocked:this.unlocked.size,total:this.definitions.length,distance:this.distance}}}const Rh="portfolio-drive-visitor-id",Nx=crypto.randomUUID?.()||`${Date.now()}-${Math.random().toString(16).slice(2)}`;class Fx{constructor(){this.isEnabled=Ux()&&!Ox()&&!!(Ya()&&$a()),this.visitorId=this.isEnabled?Bx():"",this.fingerprintHash="",this.potatoCount=null,this.zoneVisits=new Set}async init(){if(!this.isEnabled)return;this.fingerprintHash=await kx(),this.record("page_view",{sourceToken:"drive_world"});const e=await this.fetchPotatoCount();Number.isFinite(e)&&(this.potatoCount=e)}recordZone(e){!e||this.zoneVisits.has(e)||(this.zoneVisits.add(e),this.record("play_zone_visit",{sourceToken:e}))}async recordPotatoSummon(){const e=await this.record("potato_summon",{sourceToken:"potato_farm",wantsCount:!0});return Number.isFinite(e?.potato_count)?this.potatoCount=e.potato_count:Number.isFinite(this.potatoCount)&&(this.potatoCount+=1),this.potatoCount}async fetchPotatoCount(){if(!this.isEnabled)return null;const e=Ya(),t=$a();if(!e||!t)return null;try{const n=new URL(e);n.searchParams.set("page_slug","play"),n.searchParams.set("event_type","potato_summon_count");const i=await fetch(n,{headers:{apikey:t,authorization:`Bearer ${t}`}});if(!i.ok)return null;const s=await i.json();return Number(s.potato_count)}catch{return null}}async record(e,t={}){if(!this.isEnabled)return null;const n=Ya(),i=$a();if(!n||!i)return null;try{const s={page_slug:"play",event_type:e,theme:"drive_world",cursor:"vehicle",motion:"full",referrer:document.referrer||"",source_token:t.sourceToken||"",visitor_id:this.visitorId,session_id:Nx,fingerprint_hash:this.fingerprintHash,fingerprint_version:"play-v1",screen_size:`${screen.width}x${screen.height}x${window.devicePixelRatio||1}`,viewport_size:`${window.innerWidth}x${window.innerHeight}`,timezone:Intl.DateTimeFormat().resolvedOptions().timeZone||"",language:navigator.language||"",platform:navigator.platform||""},a=await fetch(n,{method:"POST",headers:{"content-type":"application/json",apikey:i,authorization:`Bearer ${i}`},body:JSON.stringify(s),keepalive:e==="page_view"});return a.ok?a.json().catch(()=>null):null}catch{return null}}}function Xl(){return globalThis.PORTFOLIO_CONFIG||{}}function Ya(){const r=Xl();return r.visitorProofEndpoint||(r.supabaseUrl?`${r.supabaseUrl.replace(/\/$/,"")}/functions/v1/visitor-proof`:"")}function $a(){return Xl().supabaseAnonKey||""}function Ux(){if(globalThis.navigator?.webdriver)return!1;const r=Xl().visitorProofHost;return!!r&&globalThis.location?.hostname===r}function Ox(){try{return localStorage.getItem("portfolio-drive-disable-analytics")==="1"}catch{return!1}}function Bx(){try{const r=localStorage.getItem(Rh);if(r)return r;const e=crypto.randomUUID?.()||`${Date.now()}-${Math.random().toString(16).slice(2)}`;return localStorage.setItem(Rh,e),e}catch{return`${Date.now()}-${Math.random().toString(16).slice(2)}`}}async function kx(){const r=[navigator.userAgent||"",navigator.language||"",navigator.platform||"",screen.width,screen.height,screen.colorDepth,window.devicePixelRatio||1,Intl.DateTimeFormat().resolvedOptions().timeZone||""].join("|");if(!crypto.subtle)return"";const e=new TextEncoder().encode(r),t=await crypto.subtle.digest("SHA-256",e);return Array.from(new Uint8Array(t)).map(n=>n.toString(16).padStart(2,"0")).join("")}class zx{constructor(e){this.RAPIER=e,this.world=new this.RAPIER.World({x:0,y:-18.5,z:0}),this.accumulator=0,this.fixedStep=1/60,this.sinceStep=0,this.dynamicVisuals=[],this.staticColliders=[]}createFixedBox(e,t,n={}){const i=this.RAPIER.RigidBodyDesc.fixed().setTranslation(e[0],e[1],e[2]);n.rotation&&i.setRotation(Ka(n.rotation));const s=this.world.createRigidBody(i),a=this.RAPIER.ColliderDesc.cuboid(t[0]/2,t[1]/2,t[2]/2).setFriction(n.friction??.85).setRestitution(n.restitution??.05);return n.sensor&&a.setSensor(!0),this.world.createCollider(a,s),this.recordStaticCollider("box",e,{name:n.debugName||"FixedBox",visualName:n.visualName||null,size:t,rotation:n.rotation||[0,0,0],sensor:!!n.sensor}),s}createBreakawayPost(e,t,n,i,s={}){const a=this.RAPIER.RigidBodyDesc.fixed().setTranslation(e[0],e[1],e[2]).setRotation(Ka([0,t,0])).setLinearDamping(.15).setAngularDamping(1.1).setCcdEnabled(!0),l=this.world.createRigidBody(a),c=this.RAPIER.ColliderDesc.cylinder(n.height/2,n.radius).setTranslation(0,n.height/2,0).setMass(n.weight).setFriction(.35).setRestitution(.05);this.world.createCollider(c,l);const u=this.RAPIER.ColliderDesc.cuboid(i.halfSize[0],i.halfSize[1],i.halfSize[2]).setTranslation(i.center[0],i.center[1],i.center[2]).setMass(i.weight).setFriction(.35).setRestitution(.05);return this.world.createCollider(u,l),this.recordStaticCollider("cylinder",[e[0],e[1]+n.height/2,e[2]],{name:s.debugName||"BreakawayPost",visualName:s.visualName||null,halfHeight:n.height/2,radius:n.radius,rotation:[0,0,0],sensor:!1,loose:!0}),l}createLooseBox(e,t,{weight:n,friction:i,restitution:s}){const a=this.world.createRigidBody(this.RAPIER.RigidBodyDesc.dynamic().setLinearDamping(.1).setAngularDamping(.6));return this.world.createCollider(this.RAPIER.ColliderDesc.cuboid(e[0]/2,e[1]/2,e[2]/2).setMass(n).setFriction(i).setRestitution(s),a),a.setEnabled(!1),this.dynamicVisuals.push({body:a,object:t}),a}setPostLoose(e,t){e.setLinvel({x:0,y:0,z:0},!1),e.setAngvel({x:0,y:0,z:0},!1),e.setBodyType(t?this.RAPIER.RigidBodyType.Dynamic:this.RAPIER.RigidBodyType.Fixed,!1),t&&e.sleep()}createFixedTrimesh(e,t,n,i={}){const s=this.RAPIER.RigidBodyDesc.fixed().setTranslation(e[0],e[1],e[2]);i.rotation&&s.setRotation(Ka(i.rotation));const a=this.world.createRigidBody(s),l=this.RAPIER.ColliderDesc.trimesh(t,n).setFriction(i.friction??.85).setRestitution(i.restitution??.04);return i.sensor&&l.setSensor(!0),this.world.createCollider(l,a),this.recordStaticCollider("trimesh",e,{name:i.debugName||"FixedTrimesh",visualName:i.visualName||null,vertices:Float32Array.from(t),indices:Uint32Array.from(n),rotation:i.rotation||[0,0,0],sensor:!!i.sensor}),a}step(e,t){this.accumulator+=Math.min(e,.05);let n=!1;for(;this.accumulator>=this.fixedStep;)t?.(this.fixedStep),this.world.step(),this.accumulator-=this.fixedStep,n=!0;this.sinceStep=this.accumulator/this.fixedStep,n&&this.syncVisuals()}syncVisuals(){for(const e of this.dynamicVisuals){const t=e.body.translation(),n=e.body.rotation();e.object.position.set(t.x,t.y,t.z),e.object.quaternion.set(n.x,n.y,n.z,n.w)}}castStaticCameraRay(e,t,n){let i=null;for(const s of this.staticColliders){if(s.sensor||s.loose||s.type==="trimesh")continue;const a=Gx(e,t,s);!Number.isFinite(a)||a<0||a>n||(!i||a<i.toi)&&(i={toi:a,name:s.name,type:s.type,visualName:s.visualName||null})}return i}recordStaticCollider(e,t,n){this.staticColliders.push({type:e,position:[...t],...n})}getColliderDebugData(){return this.staticColliders.map(e=>({...e}))}}function Ka(r){const e=new pt().setFromEuler(new qt(r[0],r[1],r[2]));return{x:e.x,y:e.y,z:e.z,w:e.w}}function Gx(r,e,t){return t.type==="ball"?Vx(r,e,new R(...t.position),t.radius):t.type==="box"?Ch(r,e,new R(...t.position),new R(t.size[0]/2,t.size[1]/2,t.size[2]/2),t.rotation||[0,0,0]):t.type==="cylinder"?Ch(r,e,new R(...t.position),new R(t.radius,t.halfHeight,t.radius),t.rotation||[0,0,0]):null}function Vx(r,e,t,n){const i=r.clone().sub(t),s=i.dot(e),a=i.dot(i)-n*n,l=s*s-a;if(l<0)return null;const c=Math.sqrt(l),u=-s-c,f=-s+c;return u>=0?u:f>=0?0:null}function Ch(r,e,t,n,i){const s=new pt().setFromEuler(new qt(i[0],i[1],i[2])).invert(),a=r.clone().sub(t).applyQuaternion(s),l=e.clone().applyQuaternion(s);return Hx(a,l,n)}function Hx(r,e,t){let n=0,i=1/0;for(const s of["x","y","z"]){const a=r[s],l=e[s],c=t[s];if(Math.abs(l)<1e-6){if(a<-c||a>c)return null;continue}let u=(-c-a)/l,f=(c-a)/l;if(u>f){const o=u;u=f,f=o}if(n=Math.max(n,u),i=Math.min(i,f),n>i)return null}return n}function ra(r,e=!1){const t=r[0].index!==null,n=new Set(Object.keys(r[0].attributes)),i=new Set(Object.keys(r[0].morphAttributes)),s={},a={},l=r[0].morphTargetsRelative,c=new xt;let u=0;for(let f=0;f<r.length;++f){const o=r[f];let h=0;if(t!==(o.index!==null))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+f+". All geometries must have compatible attributes; make sure index attribute exists among all geometries, or in none of them."),null;for(const d in o.attributes){if(!n.has(d))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+f+'. All geometries must have compatible attributes; make sure "'+d+'" attribute exists among all geometries, or in none of them.'),null;s[d]===void 0&&(s[d]=[]),s[d].push(o.attributes[d]),h++}if(h!==n.size)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+f+". Make sure all geometries have the same number of attributes."),null;if(l!==o.morphTargetsRelative)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+f+". .morphTargetsRelative must be consistent throughout all geometries."),null;for(const d in o.morphAttributes){if(!i.has(d))return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+f+".  .morphAttributes must be consistent throughout all geometries."),null;a[d]===void 0&&(a[d]=[]),a[d].push(o.morphAttributes[d])}if(e){let d;if(t)d=o.index.count;else if(o.attributes.position!==void 0)d=o.attributes.position.count;else return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed with geometry at index "+f+". The geometry must have either an index or a position attribute"),null;c.addGroup(u,d,f),u+=d}}if(t){let f=0;const o=[];for(let h=0;h<r.length;++h){const d=r[h].index;for(let p=0;p<d.count;++p)o.push(d.getX(p)+f);f+=r[h].attributes.position.count}c.setIndex(o)}for(const f in s){const o=Ph(s[f]);if(!o)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+f+" attribute."),null;c.setAttribute(f,o)}for(const f in a){const o=a[f][0].length;if(o===0)break;c.morphAttributes=c.morphAttributes||{},c.morphAttributes[f]=[];for(let h=0;h<o;++h){const d=[];for(let _=0;_<a[f].length;++_)d.push(a[f][_][h]);const p=Ph(d);if(!p)return console.error("THREE.BufferGeometryUtils: .mergeGeometries() failed while trying to merge the "+f+" morphAttribute."),null;c.morphAttributes[f].push(p)}}return c}function Ph(r){let e,t,n,i=-1,s=0;for(let u=0;u<r.length;++u){const f=r[u];if(e===void 0&&(e=f.array.constructor),e!==f.array.constructor)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.array must be of consistent array types across matching attributes."),null;if(t===void 0&&(t=f.itemSize),t!==f.itemSize)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.itemSize must be consistent across matching attributes."),null;if(n===void 0&&(n=f.normalized),n!==f.normalized)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.normalized must be consistent across matching attributes."),null;if(i===-1&&(i=f.gpuType),i!==f.gpuType)return console.error("THREE.BufferGeometryUtils: .mergeAttributes() failed. BufferAttribute.gpuType must be consistent across matching attributes."),null;s+=f.count*t}const a=new e(s),l=new mt(a,t,n);let c=0;for(let u=0;u<r.length;++u){const f=r[u];if(f.isInterleavedBufferAttribute){const o=c/t;for(let h=0,d=f.count;h<d;h++)for(let p=0;p<t;p++){const _=f.getComponent(h,p);l.setComponent(h+o,p,_)}}else a.set(f.array,c);c+=f.count*t}return i!==void 0&&(l.gpuType=i),l}function Ih(r,e){if(e===Nd)return console.warn("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Geometry already defined as triangles."),r;if(e===Zo||e===gu){let t=r.getIndex();if(t===null){const a=[],l=r.getAttribute("position");if(l!==void 0){for(let c=0;c<l.count;c++)a.push(c);r.setIndex(a),t=r.getIndex()}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Undefined position attribute. Processing not possible."),r}const n=t.count-2,i=[];if(e===Zo)for(let a=1;a<=n;a++)i.push(t.getX(0)),i.push(t.getX(a)),i.push(t.getX(a+1));else for(let a=0;a<n;a++)a%2===0?(i.push(t.getX(a)),i.push(t.getX(a+1)),i.push(t.getX(a+2))):(i.push(t.getX(a+2)),i.push(t.getX(a+1)),i.push(t.getX(a)));i.length/3!==n&&console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unable to generate correct amount of triangles.");const s=r.clone();return s.setIndex(i),s.clearGroups(),s}else return console.error("THREE.BufferGeometryUtils.toTrianglesDrawMode(): Unknown draw mode:",e),r}function Wx(r){const e=new Map,t=new Map,n=r.clone();return Hu(r,n,function(i,s){e.set(s,i),t.set(i,s)}),n.traverse(function(i){if(!i.isSkinnedMesh)return;const s=i,a=e.get(i),l=a.skeleton.bones;s.skeleton=a.skeleton.clone(),s.bindMatrix.copy(a.bindMatrix),s.skeleton.bones=l.map(function(c){return t.get(c)}),s.bind(s.skeleton,s.bindMatrix)}),n}function Hu(r,e,t){t(r,e);for(let n=0;n<r.children.length;n++)Hu(r.children[n],e.children[n],t)}class ql extends gs{constructor(e){super(e),this.dracoLoader=null,this.ktx2Loader=null,this.meshoptDecoder=null,this.pluginCallbacks=[],this.register(function(t){return new Kx(t)}),this.register(function(t){return new jx(t)}),this.register(function(t){return new rv(t)}),this.register(function(t){return new av(t)}),this.register(function(t){return new ov(t)}),this.register(function(t){return new Qx(t)}),this.register(function(t){return new Jx(t)}),this.register(function(t){return new ev(t)}),this.register(function(t){return new tv(t)}),this.register(function(t){return new $x(t)}),this.register(function(t){return new nv(t)}),this.register(function(t){return new Zx(t)}),this.register(function(t){return new sv(t)}),this.register(function(t){return new iv(t)}),this.register(function(t){return new qx(t)}),this.register(function(t){return new Lh(t,He.EXT_MESHOPT_COMPRESSION)}),this.register(function(t){return new Lh(t,He.KHR_MESHOPT_COMPRESSION)}),this.register(function(t){return new lv(t)})}load(e,t,n,i){const s=this;let a;if(this.resourcePath!=="")a=this.resourcePath;else if(this.path!==""){const u=zs.extractUrlBase(e);a=zs.resolveURL(u,this.path)}else a=zs.extractUrlBase(e);this.manager.itemStart(e);const l=function(u){i?i(u):console.error(u),s.manager.itemError(e),s.manager.itemEnd(e)},c=new Du(this.manager);c.setPath(this.path),c.setResponseType("arraybuffer"),c.setRequestHeader(this.requestHeader),c.setWithCredentials(this.withCredentials),c.load(e,function(u){try{s.parse(u,a,function(f){t(f),s.manager.itemEnd(e)},l)}catch(f){l(f)}},n,l)}setDRACOLoader(e){return this.dracoLoader=e,this}setKTX2Loader(e){return this.ktx2Loader=e,this}setMeshoptDecoder(e){return this.meshoptDecoder=e,this}register(e){return this.pluginCallbacks.indexOf(e)===-1&&this.pluginCallbacks.push(e),this}unregister(e){return this.pluginCallbacks.indexOf(e)!==-1&&this.pluginCallbacks.splice(this.pluginCallbacks.indexOf(e),1),this}parse(e,t,n,i){let s;const a={},l={},c=new TextDecoder;if(typeof e=="string")s=JSON.parse(e);else if(e instanceof ArrayBuffer)if(c.decode(new Uint8Array(e,0,4))===Wu){try{a[He.KHR_BINARY_GLTF]=new cv(e)}catch(o){i&&i(o);return}s=JSON.parse(a[He.KHR_BINARY_GLTF].content)}else s=JSON.parse(c.decode(e));else s=e;if(s.asset===void 0||s.asset.version[0]<2){i&&i(new Error("THREE.GLTFLoader: Unsupported asset. glTF versions >=2.0 are supported."));return}const u=new Sv(s,{path:t||this.resourcePath||"",crossOrigin:this.crossOrigin,requestHeader:this.requestHeader,manager:this.manager,ktx2Loader:this.ktx2Loader,meshoptDecoder:this.meshoptDecoder});u.fileLoader.setRequestHeader(this.requestHeader);for(let f=0;f<this.pluginCallbacks.length;f++){const o=this.pluginCallbacks[f](u);o.name||console.error("THREE.GLTFLoader: Invalid plugin found: missing name"),l[o.name]=o,a[o.name]=!0}if(s.extensionsUsed)for(let f=0;f<s.extensionsUsed.length;++f){const o=s.extensionsUsed[f],h=s.extensionsRequired||[];switch(o){case He.KHR_MATERIALS_UNLIT:a[o]=new Yx;break;case He.KHR_DRACO_MESH_COMPRESSION:a[o]=new hv(s,this.dracoLoader);break;case He.KHR_TEXTURE_TRANSFORM:a[o]=new uv;break;case He.KHR_MESH_QUANTIZATION:a[o]=new dv;break;default:h.indexOf(o)>=0&&l[o]===void 0&&console.warn('THREE.GLTFLoader: Unknown extension "'+o+'".')}}u.setExtensions(a),u.setPlugins(l),u.parse(n,i)}parseAsync(e,t){const n=this;return new Promise(function(i,s){n.parse(e,t,i,s)})}}function Xx(){let r={};return{get:function(e){return r[e]},add:function(e,t){r[e]=t},remove:function(e){delete r[e]},removeAll:function(){r={}}}}function bt(r,e,t){const n=r.json.materials[e];return n.extensions&&n.extensions[t]?n.extensions[t]:null}const He={KHR_BINARY_GLTF:"KHR_binary_glTF",KHR_DRACO_MESH_COMPRESSION:"KHR_draco_mesh_compression",KHR_LIGHTS_PUNCTUAL:"KHR_lights_punctual",KHR_MATERIALS_CLEARCOAT:"KHR_materials_clearcoat",KHR_MATERIALS_DISPERSION:"KHR_materials_dispersion",KHR_MATERIALS_IOR:"KHR_materials_ior",KHR_MATERIALS_SHEEN:"KHR_materials_sheen",KHR_MATERIALS_SPECULAR:"KHR_materials_specular",KHR_MATERIALS_TRANSMISSION:"KHR_materials_transmission",KHR_MATERIALS_IRIDESCENCE:"KHR_materials_iridescence",KHR_MATERIALS_ANISOTROPY:"KHR_materials_anisotropy",KHR_MATERIALS_UNLIT:"KHR_materials_unlit",KHR_MATERIALS_VOLUME:"KHR_materials_volume",KHR_TEXTURE_BASISU:"KHR_texture_basisu",KHR_TEXTURE_TRANSFORM:"KHR_texture_transform",KHR_MESH_QUANTIZATION:"KHR_mesh_quantization",KHR_MATERIALS_EMISSIVE_STRENGTH:"KHR_materials_emissive_strength",EXT_MATERIALS_BUMP:"EXT_materials_bump",EXT_TEXTURE_WEBP:"EXT_texture_webp",EXT_TEXTURE_AVIF:"EXT_texture_avif",EXT_MESHOPT_COMPRESSION:"EXT_meshopt_compression",KHR_MESHOPT_COMPRESSION:"KHR_meshopt_compression",EXT_MESH_GPU_INSTANCING:"EXT_mesh_gpu_instancing"};class qx{constructor(e){this.parser=e,this.name=He.KHR_LIGHTS_PUNCTUAL,this.cache={refs:{},uses:{}}}_markDefs(){const e=this.parser,t=this.parser.json.nodes||[];for(let n=0,i=t.length;n<i;n++){const s=t[n];s.extensions&&s.extensions[this.name]&&s.extensions[this.name].light!==void 0&&e._addNodeRef(this.cache,s.extensions[this.name].light)}}_loadLight(e){const t=this.parser,n="light:"+e;let i=t.cache.get(n);if(i)return i;const s=t.json,c=((s.extensions&&s.extensions[this.name]||{}).lights||[])[e];let u;const f=new le(16777215);c.color!==void 0&&f.setRGB(c.color[0],c.color[1],c.color[2],Xt);const o=c.range!==void 0?c.range:0;switch(c.type){case"directional":u=new Uu(f),u.target.position.set(0,0,-1),u.add(u.target);break;case"point":u=new Gr(f),u.distance=o;break;case"spot":u=new Fu(f),u.distance=o,c.spot=c.spot||{},c.spot.innerConeAngle=c.spot.innerConeAngle!==void 0?c.spot.innerConeAngle:0,c.spot.outerConeAngle=c.spot.outerConeAngle!==void 0?c.spot.outerConeAngle:Math.PI/4,u.angle=c.spot.outerConeAngle,u.penumbra=1-c.spot.innerConeAngle/c.spot.outerConeAngle,u.target.position.set(0,0,-1),u.add(u.target);break;default:throw new Error("THREE.GLTFLoader: Unexpected light type: "+c.type)}return u.position.set(0,0,0),Sn(u,c),c.intensity!==void 0&&(u.intensity=c.intensity),u.name=t.createUniqueName(c.name||"light_"+e),i=Promise.resolve(u),t.cache.add(n,i),i}getDependency(e,t){if(e==="light")return this._loadLight(t)}createNodeAttachment(e){const t=this,n=this.parser,s=n.json.nodes[e],l=(s.extensions&&s.extensions[this.name]||{}).light;return l===void 0?null:this._loadLight(l).then(function(c){return n._getNodeRef(t.cache,l,c)})}}class Yx{constructor(){this.name=He.KHR_MATERIALS_UNLIT}getMaterialType(){return Ke}extendParams(e,t,n){const i=[];e.color=new le(1,1,1),e.opacity=1;const s=t.pbrMetallicRoughness;if(s){if(Array.isArray(s.baseColorFactor)){const a=s.baseColorFactor;e.color.setRGB(a[0],a[1],a[2],Xt),e.opacity=a[3]}s.baseColorTexture!==void 0&&i.push(n.assignTexture(e,"map",s.baseColorTexture,Et))}return Promise.all(i)}}class $x{constructor(e){this.parser=e,this.name=He.KHR_MATERIALS_EMISSIVE_STRENGTH}extendMaterialParams(e,t){const n=bt(this.parser,e,this.name);return n===null||n.emissiveStrength!==void 0&&(t.emissiveIntensity=n.emissiveStrength),Promise.resolve()}}class Kx{constructor(e){this.parser=e,this.name=He.KHR_MATERIALS_CLEARCOAT}getMaterialType(e){return bt(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){const n=bt(this.parser,e,this.name);if(n===null)return Promise.resolve();const i=[];if(n.clearcoatFactor!==void 0&&(t.clearcoat=n.clearcoatFactor),n.clearcoatTexture!==void 0&&i.push(this.parser.assignTexture(t,"clearcoatMap",n.clearcoatTexture)),n.clearcoatRoughnessFactor!==void 0&&(t.clearcoatRoughness=n.clearcoatRoughnessFactor),n.clearcoatRoughnessTexture!==void 0&&i.push(this.parser.assignTexture(t,"clearcoatRoughnessMap",n.clearcoatRoughnessTexture)),n.clearcoatNormalTexture!==void 0&&(i.push(this.parser.assignTexture(t,"clearcoatNormalMap",n.clearcoatNormalTexture)),n.clearcoatNormalTexture.scale!==void 0)){const s=n.clearcoatNormalTexture.scale;t.clearcoatNormalScale=new Ee(s,s)}return Promise.all(i)}}class jx{constructor(e){this.parser=e,this.name=He.KHR_MATERIALS_DISPERSION}getMaterialType(e){return bt(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){const n=bt(this.parser,e,this.name);return n===null||(t.dispersion=n.dispersion!==void 0?n.dispersion:0),Promise.resolve()}}class Zx{constructor(e){this.parser=e,this.name=He.KHR_MATERIALS_IRIDESCENCE}getMaterialType(e){return bt(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){const n=bt(this.parser,e,this.name);if(n===null)return Promise.resolve();const i=[];return n.iridescenceFactor!==void 0&&(t.iridescence=n.iridescenceFactor),n.iridescenceTexture!==void 0&&i.push(this.parser.assignTexture(t,"iridescenceMap",n.iridescenceTexture)),n.iridescenceIor!==void 0&&(t.iridescenceIOR=n.iridescenceIor),t.iridescenceThicknessRange===void 0&&(t.iridescenceThicknessRange=[100,400]),n.iridescenceThicknessMinimum!==void 0&&(t.iridescenceThicknessRange[0]=n.iridescenceThicknessMinimum),n.iridescenceThicknessMaximum!==void 0&&(t.iridescenceThicknessRange[1]=n.iridescenceThicknessMaximum),n.iridescenceThicknessTexture!==void 0&&i.push(this.parser.assignTexture(t,"iridescenceThicknessMap",n.iridescenceThicknessTexture)),Promise.all(i)}}class Qx{constructor(e){this.parser=e,this.name=He.KHR_MATERIALS_SHEEN}getMaterialType(e){return bt(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){const n=bt(this.parser,e,this.name);if(n===null)return Promise.resolve();const i=[];if(t.sheenColor=new le(0,0,0),t.sheenRoughness=0,t.sheen=1,n.sheenColorFactor!==void 0){const s=n.sheenColorFactor;t.sheenColor.setRGB(s[0],s[1],s[2],Xt)}return n.sheenRoughnessFactor!==void 0&&(t.sheenRoughness=n.sheenRoughnessFactor),n.sheenColorTexture!==void 0&&i.push(this.parser.assignTexture(t,"sheenColorMap",n.sheenColorTexture,Et)),n.sheenRoughnessTexture!==void 0&&i.push(this.parser.assignTexture(t,"sheenRoughnessMap",n.sheenRoughnessTexture)),Promise.all(i)}}class Jx{constructor(e){this.parser=e,this.name=He.KHR_MATERIALS_TRANSMISSION}getMaterialType(e){return bt(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){const n=bt(this.parser,e,this.name);if(n===null)return Promise.resolve();const i=[];return n.transmissionFactor!==void 0&&(t.transmission=n.transmissionFactor),n.transmissionTexture!==void 0&&i.push(this.parser.assignTexture(t,"transmissionMap",n.transmissionTexture)),Promise.all(i)}}class ev{constructor(e){this.parser=e,this.name=He.KHR_MATERIALS_VOLUME}getMaterialType(e){return bt(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){const n=bt(this.parser,e,this.name);if(n===null)return Promise.resolve();const i=[];t.thickness=n.thicknessFactor!==void 0?n.thicknessFactor:0,n.thicknessTexture!==void 0&&i.push(this.parser.assignTexture(t,"thicknessMap",n.thicknessTexture)),t.attenuationDistance=n.attenuationDistance||1/0;const s=n.attenuationColor||[1,1,1];return t.attenuationColor=new le().setRGB(s[0],s[1],s[2],Xt),Promise.all(i)}}class tv{constructor(e){this.parser=e,this.name=He.KHR_MATERIALS_IOR}getMaterialType(e){return bt(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){const n=bt(this.parser,e,this.name);return n===null||(t.ior=n.ior!==void 0?n.ior:1.5),Promise.resolve()}}class nv{constructor(e){this.parser=e,this.name=He.KHR_MATERIALS_SPECULAR}getMaterialType(e){return bt(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){const n=bt(this.parser,e,this.name);if(n===null)return Promise.resolve();const i=[];t.specularIntensity=n.specularFactor!==void 0?n.specularFactor:1,n.specularTexture!==void 0&&i.push(this.parser.assignTexture(t,"specularIntensityMap",n.specularTexture));const s=n.specularColorFactor||[1,1,1];return t.specularColor=new le().setRGB(s[0],s[1],s[2],Xt),n.specularColorTexture!==void 0&&i.push(this.parser.assignTexture(t,"specularColorMap",n.specularColorTexture,Et)),Promise.all(i)}}class iv{constructor(e){this.parser=e,this.name=He.EXT_MATERIALS_BUMP}getMaterialType(e){return bt(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){const n=bt(this.parser,e,this.name);if(n===null)return Promise.resolve();const i=[];return t.bumpScale=n.bumpFactor!==void 0?n.bumpFactor:1,n.bumpTexture!==void 0&&i.push(this.parser.assignTexture(t,"bumpMap",n.bumpTexture)),Promise.all(i)}}class sv{constructor(e){this.parser=e,this.name=He.KHR_MATERIALS_ANISOTROPY}getMaterialType(e){return bt(this.parser,e,this.name)!==null?en:null}extendMaterialParams(e,t){const n=bt(this.parser,e,this.name);if(n===null)return Promise.resolve();const i=[];return n.anisotropyStrength!==void 0&&(t.anisotropy=n.anisotropyStrength),n.anisotropyRotation!==void 0&&(t.anisotropyRotation=n.anisotropyRotation),n.anisotropyTexture!==void 0&&i.push(this.parser.assignTexture(t,"anisotropyMap",n.anisotropyTexture)),Promise.all(i)}}class rv{constructor(e){this.parser=e,this.name=He.KHR_TEXTURE_BASISU}loadTexture(e){const t=this.parser,n=t.json,i=n.textures[e];if(!i.extensions||!i.extensions[this.name])return null;const s=i.extensions[this.name],a=t.options.ktx2Loader;if(!a){if(n.extensionsRequired&&n.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setKTX2Loader must be called before loading KTX2 textures");return null}return t.loadTextureImage(e,s.source,a)}}class av{constructor(e){this.parser=e,this.name=He.EXT_TEXTURE_WEBP}loadTexture(e){const t=this.name,n=this.parser,i=n.json,s=i.textures[e];if(!s.extensions||!s.extensions[t])return null;const a=s.extensions[t],l=i.images[a.source];let c=n.textureLoader;if(l.uri){const u=n.options.manager.getHandler(l.uri);u!==null&&(c=u)}return n.loadTextureImage(e,a.source,c)}}class ov{constructor(e){this.parser=e,this.name=He.EXT_TEXTURE_AVIF}loadTexture(e){const t=this.name,n=this.parser,i=n.json,s=i.textures[e];if(!s.extensions||!s.extensions[t])return null;const a=s.extensions[t],l=i.images[a.source];let c=n.textureLoader;if(l.uri){const u=n.options.manager.getHandler(l.uri);u!==null&&(c=u)}return n.loadTextureImage(e,a.source,c)}}class Lh{constructor(e,t){this.name=t,this.parser=e}loadBufferView(e){const t=this.parser.json,n=t.bufferViews[e];if(n.extensions&&n.extensions[this.name]){const i=n.extensions[this.name],s=this.parser.getDependency("buffer",i.buffer),a=this.parser.options.meshoptDecoder;if(!a||!a.supported){if(t.extensionsRequired&&t.extensionsRequired.indexOf(this.name)>=0)throw new Error("THREE.GLTFLoader: setMeshoptDecoder must be called before loading compressed files");return null}return s.then(function(l){const c=i.byteOffset||0,u=i.byteLength||0,f=i.count,o=i.byteStride,h=new Uint8Array(l,c,u);return a.decodeGltfBufferAsync?a.decodeGltfBufferAsync(f,o,h,i.mode,i.filter).then(function(d){return d.buffer}):a.ready.then(function(){const d=new ArrayBuffer(f*o);return a.decodeGltfBuffer(new Uint8Array(d),f,o,h,i.mode,i.filter),d})})}else return null}}class lv{constructor(e){this.name=He.EXT_MESH_GPU_INSTANCING,this.parser=e}createNodeMesh(e){const t=this.parser.json,n=t.nodes[e];if(!n.extensions||!n.extensions[this.name]||n.mesh===void 0)return null;const i=t.meshes[n.mesh];for(const u of i.primitives)if(u.mode!==nn.TRIANGLES&&u.mode!==nn.TRIANGLE_STRIP&&u.mode!==nn.TRIANGLE_FAN&&u.mode!==void 0)return null;const a=n.extensions[this.name].attributes,l=[],c={};for(const u in a)l.push(this.parser.getDependency("accessor",a[u]).then(f=>(c[u]=f,c[u])));return l.length<1?null:(l.push(this.parser.createNodeMesh(e)),Promise.all(l).then(u=>{const f=u.pop(),o=f.isGroup?f.children:[f],h=u[0].count,d=[];for(const p of o){const _=new De,g=new R,m=new pt,x=new R(1,1,1),M=new _n(p.geometry,p.material,h);for(let S=0;S<h;S++)c.TRANSLATION&&g.fromBufferAttribute(c.TRANSLATION,S),c.ROTATION&&m.fromBufferAttribute(c.ROTATION,S),c.SCALE&&x.fromBufferAttribute(c.SCALE,S),M.setMatrixAt(S,_.compose(g,m,x));for(const S in c)if(S==="_COLOR_0"){const E=c[S];M.instanceColor=new Jo(E.array,E.itemSize,E.normalized)}else S!=="TRANSLATION"&&S!=="ROTATION"&&S!=="SCALE"&&p.geometry.setAttribute(S,c[S]);je.prototype.copy.call(M,p),this.parser.assignFinalMaterial(M),d.push(M)}return f.isGroup?(f.clear(),f.add(...d),f):d[0]}))}}const Wu="glTF",Cs=12,Dh={JSON:1313821514,BIN:5130562};class cv{constructor(e){this.name=He.KHR_BINARY_GLTF,this.content=null,this.body=null;const t=new DataView(e,0,Cs),n=new TextDecoder;if(this.header={magic:n.decode(new Uint8Array(e.slice(0,4))),version:t.getUint32(4,!0),length:t.getUint32(8,!0)},this.header.magic!==Wu)throw new Error("THREE.GLTFLoader: Unsupported glTF-Binary header.");if(this.header.version<2)throw new Error("THREE.GLTFLoader: Legacy binary file detected.");const i=this.header.length-Cs,s=new DataView(e,Cs);let a=0;for(;a<i;){const l=s.getUint32(a,!0);a+=4;const c=s.getUint32(a,!0);if(a+=4,c===Dh.JSON){const u=new Uint8Array(e,Cs+a,l);this.content=n.decode(u)}else if(c===Dh.BIN){const u=Cs+a;this.body=e.slice(u,u+l)}a+=l}if(this.content===null)throw new Error("THREE.GLTFLoader: JSON content not found.")}}class hv{constructor(e,t){if(!t)throw new Error("THREE.GLTFLoader: No DRACOLoader instance provided.");this.name=He.KHR_DRACO_MESH_COMPRESSION,this.json=e,this.dracoLoader=t,this.dracoLoader.preload()}decodePrimitive(e,t){const n=this.json,i=this.dracoLoader,s=e.extensions[this.name].bufferView,a=e.extensions[this.name].attributes,l={},c={},u={};for(const f in a){const o=rl[f]||f.toLowerCase();l[o]=a[f]}for(const f in e.attributes){const o=rl[f]||f.toLowerCase();if(a[f]!==void 0){const h=n.accessors[e.attributes[f]],d=Qi[h.componentType];u[o]=d.name,c[o]=h.normalized===!0}}return t.getDependency("bufferView",s).then(function(f){return new Promise(function(o,h){i.decodeDracoFile(f,function(d){for(const p in d.attributes){const _=d.attributes[p],g=c[p];g!==void 0&&(_.normalized=g)}o(d)},l,u,Xt,h)})})}}class uv{constructor(){this.name=He.KHR_TEXTURE_TRANSFORM}extendTexture(e,t){return(t.texCoord===void 0||t.texCoord===e.channel)&&t.offset===void 0&&t.rotation===void 0&&t.scale===void 0||(e=e.clone(),t.texCoord!==void 0&&(e.channel=t.texCoord),t.offset!==void 0&&e.offset.fromArray(t.offset),t.rotation!==void 0&&(e.rotation=t.rotation),t.scale!==void 0&&e.repeat.fromArray(t.scale),e.needsUpdate=!0),e}}class dv{constructor(){this.name=He.KHR_MESH_QUANTIZATION}}class Xu extends fs{constructor(e,t,n,i){super(e,t,n,i)}copySampleValue_(e){const t=this.resultBuffer,n=this.sampleValues,i=this.valueSize,s=e*i*3+i;for(let a=0;a!==i;a++)t[a]=n[s+a];return t}interpolate_(e,t,n,i){const s=this.resultBuffer,a=this.sampleValues,l=this.valueSize,c=l*2,u=l*3,f=i-t,o=(n-t)/f,h=o*o,d=h*o,p=e*u,_=p-u,g=-2*d+3*h,m=d-h,x=1-g,M=m-h+o;for(let S=0;S!==l;S++){const E=a[_+S+l],T=a[_+S+c]*f,P=a[p+S+l],v=a[p+S]*f;s[S]=x*E+M*T+g*P+m*v}return s}}const fv=new pt;class pv extends Xu{interpolate_(e,t,n,i){const s=super.interpolate_(e,t,n,i);return fv.fromArray(s).normalize().toArray(s),s}}const nn={POINTS:0,LINES:1,LINE_LOOP:2,LINE_STRIP:3,TRIANGLES:4,TRIANGLE_STRIP:5,TRIANGLE_FAN:6},Qi={5120:Int8Array,5121:Uint8Array,5122:Int16Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array},Nh={9728:At,9729:_t,9984:cu,9985:Ur,9986:Ns,9987:Vn},Fh={33071:Tn,33648:Xr,10497:ns},ja={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT2:4,MAT3:9,MAT4:16},rl={POSITION:"position",NORMAL:"normal",TANGENT:"tangent",TEXCOORD_0:"uv",TEXCOORD_1:"uv1",TEXCOORD_2:"uv2",TEXCOORD_3:"uv3",COLOR_0:"color",WEIGHTS_0:"skinWeight",JOINTS_0:"skinIndex"},ni={scale:"scale",translation:"position",rotation:"quaternion",weights:"morphTargetInfluences"},mv={CUBICSPLINE:void 0,LINEAR:Xs,STEP:Ws},Za={OPAQUE:"OPAQUE",MASK:"MASK",BLEND:"BLEND"};function gv(r){return r.DefaultMaterial===void 0&&(r.DefaultMaterial=new kl({color:16777215,emissive:0,metalness:1,roughness:1,transparent:!1,depthTest:!0,side:on})),r.DefaultMaterial}function xi(r,e,t){for(const n in t.extensions)r[n]===void 0&&(e.userData.gltfExtensions=e.userData.gltfExtensions||{},e.userData.gltfExtensions[n]=t.extensions[n])}function Sn(r,e){e.extras!==void 0&&(typeof e.extras=="object"?Object.assign(r.userData,e.extras):console.warn("THREE.GLTFLoader: Ignoring primitive type .extras, "+e.extras))}function _v(r,e,t){let n=!1,i=!1,s=!1;for(let u=0,f=e.length;u<f;u++){const o=e[u];if(o.POSITION!==void 0&&(n=!0),o.NORMAL!==void 0&&(i=!0),o.COLOR_0!==void 0&&(s=!0),n&&i&&s)break}if(!n&&!i&&!s)return Promise.resolve(r);const a=[],l=[],c=[];for(let u=0,f=e.length;u<f;u++){const o=e[u];if(n){const h=o.POSITION!==void 0?t.getDependency("accessor",o.POSITION):r.attributes.position;a.push(h)}if(i){const h=o.NORMAL!==void 0?t.getDependency("accessor",o.NORMAL):r.attributes.normal;l.push(h)}if(s){const h=o.COLOR_0!==void 0?t.getDependency("accessor",o.COLOR_0):r.attributes.color;c.push(h)}}return Promise.all([Promise.all(a),Promise.all(l),Promise.all(c)]).then(function(u){const f=u[0],o=u[1],h=u[2];return n&&(r.morphAttributes.position=f),i&&(r.morphAttributes.normal=o),s&&(r.morphAttributes.color=h),r.morphTargetsRelative=!0,r})}function xv(r,e){if(r.updateMorphTargets(),e.weights!==void 0)for(let t=0,n=e.weights.length;t<n;t++)r.morphTargetInfluences[t]=e.weights[t];if(e.extras&&Array.isArray(e.extras.targetNames)){const t=e.extras.targetNames;if(r.morphTargetInfluences.length===t.length){r.morphTargetDictionary={};for(let n=0,i=t.length;n<i;n++)r.morphTargetDictionary[t[n]]=n}else console.warn("THREE.GLTFLoader: Invalid extras.targetNames length. Ignoring names.")}}function vv(r){let e;const t=r.extensions&&r.extensions[He.KHR_DRACO_MESH_COMPRESSION];if(t?e="draco:"+t.bufferView+":"+t.indices+":"+Qa(t.attributes):e=r.indices+":"+Qa(r.attributes)+":"+r.mode,r.targets!==void 0)for(let n=0,i=r.targets.length;n<i;n++)e+=":"+Qa(r.targets[n]);return e}function Qa(r){let e="";const t=Object.keys(r).sort();for(let n=0,i=t.length;n<i;n++)e+=t[n]+":"+r[t[n]]+";";return e}function al(r){switch(r){case Int8Array:return 1/127;case Uint8Array:return 1/255;case Int16Array:return 1/32767;case Uint16Array:return 1/65535;default:throw new Error("THREE.GLTFLoader: Unsupported normalized accessor component type.")}}function yv(r){return r.search(/\.jpe?g($|\?)/i)>0||r.search(/^data\:image\/jpeg/)===0?"image/jpeg":r.search(/\.webp($|\?)/i)>0||r.search(/^data\:image\/webp/)===0?"image/webp":r.search(/\.ktx2($|\?)/i)>0||r.search(/^data\:image\/ktx2/)===0?"image/ktx2":"image/png"}const Mv=new De;class Sv{constructor(e={},t={}){this.json=e,this.extensions={},this.plugins={},this.options=t,this.cache=new Xx,this.associations=new Map,this.primitiveCache={},this.nodeCache={},this.meshCache={refs:{},uses:{}},this.cameraCache={refs:{},uses:{}},this.lightCache={refs:{},uses:{}},this.sourceCache={},this.textureCache={},this.nodeNamesUsed={};let n=!1,i=-1,s=!1,a=-1;if(typeof navigator<"u"&&typeof navigator.userAgent<"u"){const l=navigator.userAgent;n=/^((?!chrome|android).)*safari/i.test(l)===!0;const c=l.match(/Version\/(\d+)/);i=n&&c?parseInt(c[1],10):-1,s=l.indexOf("Firefox")>-1,a=s?l.match(/Firefox\/([0-9]+)\./)[1]:-1}typeof createImageBitmap>"u"||n&&i<17||s&&a<98?this.textureLoader=new hp(this.options.manager):this.textureLoader=new pp(this.options.manager),this.textureLoader.setCrossOrigin(this.options.crossOrigin),this.textureLoader.setRequestHeader(this.options.requestHeader),this.fileLoader=new Du(this.options.manager),this.fileLoader.setResponseType("arraybuffer"),this.options.crossOrigin==="use-credentials"&&this.fileLoader.setWithCredentials(!0)}setExtensions(e){this.extensions=e}setPlugins(e){this.plugins=e}parse(e,t){const n=this,i=this.json,s=this.extensions;this.cache.removeAll(),this.nodeCache={},this._invokeAll(function(a){return a._markDefs&&a._markDefs()}),Promise.all(this._invokeAll(function(a){return a.beforeRoot&&a.beforeRoot()})).then(function(){return Promise.all([n.getDependencies("scene"),n.getDependencies("animation"),n.getDependencies("camera")])}).then(function(a){const l={scene:a[0][i.scene||0],scenes:a[0],animations:a[1],cameras:a[2],asset:i.asset,parser:n,userData:{}};return xi(s,l,i),Sn(l,i),Promise.all(n._invokeAll(function(c){return c.afterRoot&&c.afterRoot(l)})).then(function(){for(const c of l.scenes)c.updateMatrixWorld();e(l)})}).catch(t)}_markDefs(){const e=this.json.nodes||[],t=this.json.skins||[],n=this.json.meshes||[];for(let i=0,s=t.length;i<s;i++){const a=t[i].joints;for(let l=0,c=a.length;l<c;l++)e[a[l]].isBone=!0}for(let i=0,s=e.length;i<s;i++){const a=e[i];a.mesh!==void 0&&(this._addNodeRef(this.meshCache,a.mesh),a.skin!==void 0&&(n[a.mesh].isSkinnedMesh=!0)),a.camera!==void 0&&this._addNodeRef(this.cameraCache,a.camera)}}_addNodeRef(e,t){t!==void 0&&(e.refs[t]===void 0&&(e.refs[t]=e.uses[t]=0),e.refs[t]++)}_getNodeRef(e,t,n){if(e.refs[t]<=1)return n;const i=n.clone(),s=(a,l)=>{const c=this.associations.get(a);c!=null&&this.associations.set(l,c);for(const[u,f]of a.children.entries())s(f,l.children[u])};return s(n,i),i.name+="_instance_"+e.uses[t]++,i}_invokeOne(e){const t=Object.values(this.plugins);t.push(this);for(let n=0;n<t.length;n++){const i=e(t[n]);if(i)return i}return null}_invokeAll(e){const t=Object.values(this.plugins);t.unshift(this);const n=[];for(let i=0;i<t.length;i++){const s=e(t[i]);s&&n.push(s)}return n}getDependency(e,t){const n=e+":"+t;let i=this.cache.get(n);if(!i){switch(e){case"scene":i=this.loadScene(t);break;case"node":i=this._invokeOne(function(s){return s.loadNode&&s.loadNode(t)});break;case"mesh":i=this._invokeOne(function(s){return s.loadMesh&&s.loadMesh(t)});break;case"accessor":i=this.loadAccessor(t);break;case"bufferView":i=this._invokeOne(function(s){return s.loadBufferView&&s.loadBufferView(t)});break;case"buffer":i=this.loadBuffer(t);break;case"material":i=this._invokeOne(function(s){return s.loadMaterial&&s.loadMaterial(t)});break;case"texture":i=this._invokeOne(function(s){return s.loadTexture&&s.loadTexture(t)});break;case"skin":i=this.loadSkin(t);break;case"animation":i=this._invokeOne(function(s){return s.loadAnimation&&s.loadAnimation(t)});break;case"camera":i=this.loadCamera(t);break;default:if(i=this._invokeOne(function(s){return s!=this&&s.getDependency&&s.getDependency(e,t)}),!i)throw new Error("Unknown type: "+e);break}this.cache.add(n,i)}return i}getDependencies(e){let t=this.cache.get(e);if(!t){const n=this,i=this.json[e+(e==="mesh"?"es":"s")]||[];t=Promise.all(i.map(function(s,a){return n.getDependency(e,a)})),this.cache.add(e,t)}return t}loadBuffer(e){const t=this.json.buffers[e],n=this.fileLoader;if(t.type&&t.type!=="arraybuffer")throw new Error("THREE.GLTFLoader: "+t.type+" buffer type is not supported.");if(t.uri===void 0&&e===0)return Promise.resolve(this.extensions[He.KHR_BINARY_GLTF].body);const i=this.options;return new Promise(function(s,a){n.load(zs.resolveURL(t.uri,i.path),s,void 0,function(){a(new Error('THREE.GLTFLoader: Failed to load buffer "'+t.uri+'".'))})})}loadBufferView(e){const t=this.json.bufferViews[e];return this.getDependency("buffer",t.buffer).then(function(n){const i=t.byteLength||0,s=t.byteOffset||0;return n.slice(s,s+i)})}loadAccessor(e){const t=this,n=this.json,i=this.json.accessors[e];if(i.bufferView===void 0&&i.sparse===void 0){const a=ja[i.type],l=Qi[i.componentType],c=i.normalized===!0,u=new l(i.count*a);return Promise.resolve(new mt(u,a,c))}const s=[];return i.bufferView!==void 0?s.push(this.getDependency("bufferView",i.bufferView)):s.push(null),i.sparse!==void 0&&(s.push(this.getDependency("bufferView",i.sparse.indices.bufferView)),s.push(this.getDependency("bufferView",i.sparse.values.bufferView))),Promise.all(s).then(function(a){const l=a[0],c=ja[i.type],u=Qi[i.componentType],f=u.BYTES_PER_ELEMENT,o=f*c,h=i.byteOffset||0,d=i.bufferView!==void 0?n.bufferViews[i.bufferView].byteStride:void 0,p=i.normalized===!0;let _,g;if(d&&d!==o){const m=Math.floor(h/d),x="InterleavedBuffer:"+i.bufferView+":"+i.componentType+":"+m+":"+i.count;let M=t.cache.get(x);M||(_=new u(l,m*d,i.count*d/f),M=new Lf(_,d/f),t.cache.add(x,M)),g=new Il(M,c,h%d/f,p)}else l===null?_=new u(i.count*c):_=new u(l,h,i.count*c),g=new mt(_,c,p);if(i.sparse!==void 0){const m=ja.SCALAR,x=Qi[i.sparse.indices.componentType],M=i.sparse.indices.byteOffset||0,S=i.sparse.values.byteOffset||0,E=new x(a[1],M,i.sparse.count*m),T=new u(a[2],S,i.sparse.count*c);l!==null&&(g=new mt(g.array.slice(),g.itemSize,g.normalized)),g.normalized=!1;for(let P=0,v=E.length;P<v;P++){const b=E[P];if(g.setX(b,T[P*c]),c>=2&&g.setY(b,T[P*c+1]),c>=3&&g.setZ(b,T[P*c+2]),c>=4&&g.setW(b,T[P*c+3]),c>=5)throw new Error("THREE.GLTFLoader: Unsupported itemSize in sparse BufferAttribute.")}g.normalized=p}return g})}loadTexture(e){const t=this.json,n=this.options,s=t.textures[e].source,a=t.images[s];let l=this.textureLoader;if(a.uri){const c=n.manager.getHandler(a.uri);c!==null&&(l=c)}return this.loadTextureImage(e,s,l)}loadTextureImage(e,t,n){const i=this,s=this.json,a=s.textures[e],l=s.images[t],c=(l.uri||l.bufferView)+":"+a.sampler;if(this.textureCache[c])return this.textureCache[c];const u=this.loadImageSource(t,n).then(function(f){f.flipY=!1,f.name=a.name||l.name||"",f.name===""&&typeof l.uri=="string"&&l.uri.startsWith("data:image/")===!1&&(f.name=l.uri);const h=(s.samplers||{})[a.sampler]||{};return f.magFilter=Nh[h.magFilter]||_t,f.minFilter=Nh[h.minFilter]||Vn,f.wrapS=Fh[h.wrapS]||ns,f.wrapT=Fh[h.wrapT]||ns,f.generateMipmaps=!f.isCompressedTexture&&f.minFilter!==At&&f.minFilter!==_t,i.associations.set(f,{textures:e}),f}).catch(function(){return null});return this.textureCache[c]=u,u}loadImageSource(e,t){const n=this,i=this.json,s=this.options;if(this.sourceCache[e]!==void 0)return this.sourceCache[e].then(o=>o.clone());const a=i.images[e],l=self.URL||self.webkitURL;let c=a.uri||"",u=!1;if(a.bufferView!==void 0)c=n.getDependency("bufferView",a.bufferView).then(function(o){u=!0;const h=new Blob([o],{type:a.mimeType});return c=l.createObjectURL(h),c});else if(a.uri===void 0)throw new Error("THREE.GLTFLoader: Image "+e+" is missing URI and bufferView");const f=Promise.resolve(c).then(function(o){return new Promise(function(h,d){let p=h;t.isImageBitmapLoader===!0&&(p=function(_){const g=new Ct(_);g.needsUpdate=!0,h(g)}),t.load(zs.resolveURL(o,s.path),p,void 0,d)})}).then(function(o){return u===!0&&l.revokeObjectURL(c),Sn(o,a),o.userData.mimeType=a.mimeType||yv(a.uri),o}).catch(function(o){throw console.error("THREE.GLTFLoader: Couldn't load texture",c),o});return this.sourceCache[e]=f,f}assignTexture(e,t,n,i){const s=this;return this.getDependency("texture",n.index).then(function(a){if(!a)return null;if(n.texCoord!==void 0&&n.texCoord>0&&(a=a.clone(),a.channel=n.texCoord),s.extensions[He.KHR_TEXTURE_TRANSFORM]){const l=n.extensions!==void 0?n.extensions[He.KHR_TEXTURE_TRANSFORM]:void 0;if(l){const c=s.associations.get(a);a=s.extensions[He.KHR_TEXTURE_TRANSFORM].extendTexture(a,l),s.associations.set(a,c)}}return i!==void 0&&(a.colorSpace=i),e[t]=a,a})}assignFinalMaterial(e){const t=e.geometry;let n=e.material;const i=t.attributes.tangent===void 0,s=t.attributes.color!==void 0,a=t.attributes.normal===void 0;if(e.isPoints){const l="PointsMaterial:"+n.uuid;let c=this.cache.get(l);c||(c=new Eu,gn.prototype.copy.call(c,n),c.color.copy(n.color),c.map=n.map,c.sizeAttenuation=!1,this.cache.add(l,c)),n=c}else if(e.isLine){const l="LineBasicMaterial:"+n.uuid;let c=this.cache.get(l);c||(c=new Tu,gn.prototype.copy.call(c,n),c.color.copy(n.color),c.map=n.map,this.cache.add(l,c)),n=c}if(i||s||a){let l="ClonedMaterial:"+n.uuid+":";i&&(l+="derivative-tangents:"),s&&(l+="vertex-colors:"),a&&(l+="flat-shading:");let c=this.cache.get(l);c||(c=n.clone(),s&&(c.vertexColors=!0),a&&(c.flatShading=!0),i&&(c.normalScale&&(c.normalScale.y*=-1),c.clearcoatNormalScale&&(c.clearcoatNormalScale.y*=-1)),this.cache.add(l,c),this.associations.set(c,this.associations.get(n))),n=c}e.material=n}getMaterialType(){return kl}loadMaterial(e){const t=this,n=this.json,i=this.extensions,s=n.materials[e];let a;const l={},c=s.extensions||{},u=[];if(c[He.KHR_MATERIALS_UNLIT]){const o=i[He.KHR_MATERIALS_UNLIT];a=o.getMaterialType(),u.push(o.extendParams(l,s,t))}else{const o=s.pbrMetallicRoughness||{};if(l.color=new le(1,1,1),l.opacity=1,Array.isArray(o.baseColorFactor)){const h=o.baseColorFactor;l.color.setRGB(h[0],h[1],h[2],Xt),l.opacity=h[3]}o.baseColorTexture!==void 0&&u.push(t.assignTexture(l,"map",o.baseColorTexture,Et)),l.metalness=o.metallicFactor!==void 0?o.metallicFactor:1,l.roughness=o.roughnessFactor!==void 0?o.roughnessFactor:1,o.metallicRoughnessTexture!==void 0&&(u.push(t.assignTexture(l,"metalnessMap",o.metallicRoughnessTexture)),u.push(t.assignTexture(l,"roughnessMap",o.metallicRoughnessTexture))),a=this._invokeOne(function(h){return h.getMaterialType&&h.getMaterialType(e)}),u.push(Promise.all(this._invokeAll(function(h){return h.extendMaterialParams&&h.extendMaterialParams(e,l)})))}s.doubleSided===!0&&(l.side=yt);const f=s.alphaMode||Za.OPAQUE;if(f===Za.BLEND?(l.transparent=!0,l.depthWrite=!1):(l.transparent=!1,f===Za.MASK&&(l.alphaTest=s.alphaCutoff!==void 0?s.alphaCutoff:.5)),s.normalTexture!==void 0&&a!==Ke&&(u.push(t.assignTexture(l,"normalMap",s.normalTexture)),l.normalScale=new Ee(1,1),s.normalTexture.scale!==void 0)){const o=s.normalTexture.scale;l.normalScale.set(o,o)}if(s.occlusionTexture!==void 0&&a!==Ke&&(u.push(t.assignTexture(l,"aoMap",s.occlusionTexture)),s.occlusionTexture.strength!==void 0&&(l.aoMapIntensity=s.occlusionTexture.strength)),s.emissiveFactor!==void 0&&a!==Ke){const o=s.emissiveFactor;l.emissive=new le().setRGB(o[0],o[1],o[2],Xt)}return s.emissiveTexture!==void 0&&a!==Ke&&u.push(t.assignTexture(l,"emissiveMap",s.emissiveTexture,Et)),Promise.all(u).then(function(){const o=new a(l);return s.name&&(o.name=s.name),Sn(o,s),t.associations.set(o,{materials:e}),s.extensions&&xi(i,o,s),o})}createUniqueName(e){const t=it.sanitizeNodeName(e||"");return t in this.nodeNamesUsed?t+"_"+ ++this.nodeNamesUsed[t]:(this.nodeNamesUsed[t]=0,t)}loadGeometries(e){const t=this,n=this.extensions,i=this.primitiveCache;function s(l){return n[He.KHR_DRACO_MESH_COMPRESSION].decodePrimitive(l,t).then(function(c){return Uh(c,l,t)})}const a=[];for(let l=0,c=e.length;l<c;l++){const u=e[l],f=vv(u),o=i[f];if(o)a.push(o.promise);else{let h;u.extensions&&u.extensions[He.KHR_DRACO_MESH_COMPRESSION]?h=s(u):h=Uh(new xt,u,t),i[f]={primitive:u,promise:h},a.push(h)}}return Promise.all(a)}loadMesh(e){const t=this,n=this.json,i=this.extensions,s=n.meshes[e],a=s.primitives,l=[];for(let c=0,u=a.length;c<u;c++){const f=a[c].material===void 0?gv(this.cache):this.getDependency("material",a[c].material);l.push(f)}return l.push(t.loadGeometries(a)),Promise.all(l).then(function(c){const u=c.slice(0,c.length-1),f=c[c.length-1],o=[];for(let d=0,p=f.length;d<p;d++){const _=f[d],g=a[d];let m;const x=u[d];if(g.mode===nn.TRIANGLES||g.mode===nn.TRIANGLE_STRIP||g.mode===nn.TRIANGLE_FAN||g.mode===void 0)m=s.isSkinnedMesh===!0?new Uf(_,x):new lt(_,x),m.isSkinnedMesh===!0&&m.normalizeSkinWeights(),g.mode===nn.TRIANGLE_STRIP?m.geometry=Ih(m.geometry,gu):g.mode===nn.TRIANGLE_FAN&&(m.geometry=Ih(m.geometry,Zo));else if(g.mode===nn.LINES)m=new Vf(_,x);else if(g.mode===nn.LINE_STRIP)m=new Nl(_,x);else if(g.mode===nn.LINE_LOOP)m=new Hf(_,x);else if(g.mode===nn.POINTS)m=new Wf(_,x);else throw new Error("THREE.GLTFLoader: Primitive mode unsupported: "+g.mode);Object.keys(m.geometry.morphAttributes).length>0&&xv(m,s),m.name=t.createUniqueName(s.name||"mesh_"+e),Sn(m,s),g.extensions&&xi(i,m,g),t.assignFinalMaterial(m),o.push(m)}for(let d=0,p=o.length;d<p;d++)t.associations.set(o[d],{meshes:e,primitives:d});if(o.length===1)return s.extensions&&xi(i,o[0],s),o[0];const h=new Ft;s.extensions&&xi(i,h,s),t.associations.set(h,{meshes:e});for(let d=0,p=o.length;d<p;d++)h.add(o[d]);return h})}loadCamera(e){let t;const n=this.json.cameras[e],i=n[n.type];if(!i){console.warn("THREE.GLTFLoader: Missing camera parameters.");return}return n.type==="perspective"?t=new Ht(ut.radToDeg(i.yfov),i.aspectRatio||1,i.znear||1,i.zfar||2e6):n.type==="orthographic"&&(t=new Qs(-i.xmag,i.xmag,i.ymag,-i.ymag,i.znear,i.zfar)),n.name&&(t.name=this.createUniqueName(n.name)),Sn(t,n),Promise.resolve(t)}loadSkin(e){const t=this.json.skins[e],n=[];for(let i=0,s=t.joints.length;i<s;i++)n.push(this._loadNodeShallow(t.joints[i]));return t.inverseBindMatrices!==void 0?n.push(this.getDependency("accessor",t.inverseBindMatrices)):n.push(null),Promise.all(n).then(function(i){const s=i.pop(),a=i,l=[],c=[];for(let u=0,f=a.length;u<f;u++){const o=a[u];if(o){l.push(o);const h=new De;s!==null&&h.fromArray(s.array,u*16),c.push(h)}else console.warn('THREE.GLTFLoader: Joint "%s" could not be found.',t.joints[u])}return new Ll(l,c)})}loadAnimation(e){const t=this.json,n=this,i=t.animations[e],s=i.name?i.name:"animation_"+e,a=[],l=[],c=[],u=[],f=[];for(let o=0,h=i.channels.length;o<h;o++){const d=i.channels[o],p=i.samplers[d.sampler],_=d.target,g=_.node,m=i.parameters!==void 0?i.parameters[p.input]:p.input,x=i.parameters!==void 0?i.parameters[p.output]:p.output;_.node!==void 0&&(a.push(this.getDependency("node",g)),l.push(this.getDependency("accessor",m)),c.push(this.getDependency("accessor",x)),u.push(p),f.push(_))}return Promise.all([Promise.all(a),Promise.all(l),Promise.all(c),Promise.all(u),Promise.all(f)]).then(function(o){const h=o[0],d=o[1],p=o[2],_=o[3],g=o[4],m=[];for(let M=0,S=h.length;M<S;M++){const E=h[M],T=d[M],P=p[M],v=_[M],b=g[M];if(E===void 0)continue;E.updateMatrix&&E.updateMatrix();const U=n._createAnimationTracks(E,T,P,v,b);if(U)for(let C=0;C<U.length;C++)m.push(U[C])}const x=new ip(s,void 0,m);return Sn(x,i),x})}createNodeMesh(e){const t=this.json,n=this,i=t.nodes[e];return i.mesh===void 0?null:n.getDependency("mesh",i.mesh).then(function(s){const a=n._getNodeRef(n.meshCache,i.mesh,s);return i.weights!==void 0&&a.traverse(function(l){if(l.isMesh)for(let c=0,u=i.weights.length;c<u;c++)l.morphTargetInfluences[c]=i.weights[c]}),a})}loadNode(e){const t=this.json,n=this,i=t.nodes[e],s=n._loadNodeShallow(e),a=[],l=i.children||[];for(let u=0,f=l.length;u<f;u++)a.push(n.getDependency("node",l[u]));const c=i.skin===void 0?Promise.resolve(null):n.getDependency("skin",i.skin);return Promise.all([s,Promise.all(a),c]).then(function(u){const f=u[0],o=u[1],h=u[2];h!==null&&f.traverse(function(d){d.isSkinnedMesh&&d.bind(h,Mv)});for(let d=0,p=o.length;d<p;d++)f.add(o[d]);if(f.userData.pivot!==void 0&&o.length>0){const d=f.userData.pivot,p=o[0];f.pivot=new R().fromArray(d),f.position.x-=d[0],f.position.y-=d[1],f.position.z-=d[2],p.position.set(0,0,0),delete f.userData.pivot}return f})}_loadNodeShallow(e){const t=this.json,n=this.extensions,i=this;if(this.nodeCache[e]!==void 0)return this.nodeCache[e];const s=t.nodes[e],a=s.name?i.createUniqueName(s.name):"",l=[],c=i._invokeOne(function(u){return u.createNodeMesh&&u.createNodeMesh(e)});return c&&l.push(c),s.camera!==void 0&&l.push(i.getDependency("camera",s.camera).then(function(u){return i._getNodeRef(i.cameraCache,s.camera,u)})),i._invokeAll(function(u){return u.createNodeAttachment&&u.createNodeAttachment(e)}).forEach(function(u){l.push(u)}),this.nodeCache[e]=Promise.all(l).then(function(u){let f;if(s.isBone===!0?f=new wu:u.length>1?f=new Ft:u.length===1?f=u[0]:f=new je,f!==u[0])for(let o=0,h=u.length;o<h;o++)f.add(u[o]);if(s.name&&(f.userData.name=s.name,f.name=a),Sn(f,s),s.extensions&&xi(n,f,s),s.matrix!==void 0){const o=new De;o.fromArray(s.matrix),f.applyMatrix4(o)}else s.translation!==void 0&&f.position.fromArray(s.translation),s.rotation!==void 0&&f.quaternion.fromArray(s.rotation),s.scale!==void 0&&f.scale.fromArray(s.scale);if(!i.associations.has(f))i.associations.set(f,{});else if(s.mesh!==void 0&&i.meshCache.refs[s.mesh]>1){const o=i.associations.get(f);i.associations.set(f,{...o})}return i.associations.get(f).nodes=e,f}),this.nodeCache[e]}loadScene(e){const t=this.extensions,n=this.json.scenes[e],i=this,s=new Ft;n.name&&(s.name=i.createUniqueName(n.name)),Sn(s,n),n.extensions&&xi(t,s,n);const a=n.nodes||[],l=[];for(let c=0,u=a.length;c<u;c++)l.push(i.getDependency("node",a[c]));return Promise.all(l).then(function(c){for(let f=0,o=c.length;f<o;f++){const h=c[f];h.parent!==null?s.add(Wx(h)):s.add(h)}const u=f=>{const o=new Map;for(const[h,d]of i.associations)(h instanceof gn||h instanceof Ct)&&o.set(h,d);return f.traverse(h=>{const d=i.associations.get(h);d!=null&&o.set(h,d)}),o};return i.associations=u(s),s})}_createAnimationTracks(e,t,n,i,s){const a=[],l=e.name?e.name:e.uuid,c=[];ni[s.path]===ni.weights?e.traverse(function(h){h.morphTargetInfluences&&c.push(h.name?h.name:h.uuid)}):c.push(l);let u;switch(ni[s.path]){case ni.weights:u=os;break;case ni.rotation:u=ls;break;case ni.translation:case ni.scale:u=cs;break;default:n.itemSize===1?u=os:u=cs;break}const f=i.interpolation!==void 0?mv[i.interpolation]:Xs,o=this._getArrayFromAccessor(n);for(let h=0,d=c.length;h<d;h++){const p=new u(c[h]+"."+ni[s.path],t.array,o,f);i.interpolation==="CUBICSPLINE"&&this._createCubicSplineTrackInterpolant(p),a.push(p)}return a}_getArrayFromAccessor(e){let t=e.array;if(e.normalized){const n=al(t.constructor),i=new Float32Array(t.length);for(let s=0,a=t.length;s<a;s++)i[s]=t[s]*n;t=i}return t}_createCubicSplineTrackInterpolant(e){e.createInterpolant=function(n){const i=this instanceof ls?pv:Xu;return new i(this.times,this.values,this.getValueSize()/3,n)},e.createInterpolant.isInterpolantFactoryMethodGLTFCubicSpline=!0}}function bv(r,e,t){const n=e.attributes,i=new qn;if(n.POSITION!==void 0){const l=t.json.accessors[n.POSITION],c=l.min,u=l.max;if(c!==void 0&&u!==void 0){if(i.set(new R(c[0],c[1],c[2]),new R(u[0],u[1],u[2])),l.normalized){const f=al(Qi[l.componentType]);i.min.multiplyScalar(f),i.max.multiplyScalar(f)}}else{console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.");return}}else return;const s=e.targets;if(s!==void 0){const l=new R,c=new R;for(let u=0,f=s.length;u<f;u++){const o=s[u];if(o.POSITION!==void 0){const h=t.json.accessors[o.POSITION],d=h.min,p=h.max;if(d!==void 0&&p!==void 0){if(c.setX(Math.max(Math.abs(d[0]),Math.abs(p[0]))),c.setY(Math.max(Math.abs(d[1]),Math.abs(p[1]))),c.setZ(Math.max(Math.abs(d[2]),Math.abs(p[2]))),h.normalized){const _=al(Qi[h.componentType]);c.multiplyScalar(_)}l.max(c)}else console.warn("THREE.GLTFLoader: Missing min/max properties for accessor POSITION.")}}i.expandByVector(l)}r.boundingBox=i;const a=new Ln;i.getCenter(a.center),a.radius=i.min.distanceTo(i.max)/2,r.boundingSphere=a}function Uh(r,e,t){const n=e.attributes,i=[];function s(a,l){return t.getDependency("accessor",a).then(function(c){r.setAttribute(l,c)})}for(const a in n){const l=rl[a]||a.toLowerCase();l in r.attributes||i.push(s(n[a],l))}if(e.indices!==void 0&&!r.index){const a=t.getDependency("accessor",e.indices).then(function(l){r.setIndex(l)});i.push(a)}return We.workingColorSpace!==Xt&&"COLOR_0"in n&&console.warn(`THREE.GLTFLoader: Converting vertex colors from "srgb-linear" to "${We.workingColorSpace}" not supported.`),Sn(r,e),bv(r,e,t),Promise.all(i).then(function(){return e.targets!==void 0?_v(r,e.targets,t):r})}const rn=[{x:-.88,y:-.36,z:1.58,front:!0},{x:.88,y:-.36,z:1.58,front:!0},{x:-.88,y:-.36,z:-1.64,front:!1},{x:.88,y:-.36,z:-1.64,front:!1}],ol=.43,ll=.28,qu=.18,Vi=2,wv=.5,Tv=.5,Ev=.16,Ja=2.6,Hi={id:"road",audioId:"road",forwardGrip:1,sideGrip:1,engineFactor:1,topSpeedFactor:1};class Av{constructor({physics:e,body:t}){this.physics=e,this.RAPIER=e.RAPIER,this.body=t,this.controller=e.world.createVehicleController(t),this.steering=0,this.throttle=0,this.speed=0,this.localSpeed=0,this.groundedWheels=0,this.boostCooldown=0,this.burnoutCharge=0,this.wasBurnout=!1,this.burnoutBlocked=!1,this.forwardHoldTime=0,this.wheelieTimer=0,this.wheelieCooldown=0,this.stuckTimer=0,this.surface=Hi,this.driveState={boost:!1,handbrake:!1,throttle:0,slip:0,burnout:!1,wheelie:!1,surface:"road"},this.setupWheels()}setSurface(e){this.surface=e?{...Hi,...e}:Hi}setupWheels(){this.radius=ol;for(const e of rn)this.controller.addWheel({x:e.x,y:e.y,z:e.z},{x:0,y:-1,z:0},{x:-1,y:0,z:0},ll,this.radius);for(let e=0;e<rn.length;e+=1)this.controller.setWheelFrictionSlip(e,1.82),this.controller.setWheelSideFrictionStiffness(e,9.8),this.controller.setWheelSuspensionStiffness(e,34),this.controller.setWheelSuspensionCompression(e,12.8),this.controller.setWheelSuspensionRelaxation(e,14.2),this.controller.setWheelMaxSuspensionTravel(e,qu),this.controller.setWheelMaxSuspensionForce(e,430)}update(e,t){const n=e.joystick,i=e.actions.forward||n.y<-.22,s=e.actions.backward||n.y>.22,a=e.actions.left||n.x<-.22,l=e.actions.right||n.x>.22,c=e.actions.handbrake,u=e.actions.brake,f=this.surface||Hi,o=this.body.linvel(),h=this.getLocalVelocity(o);this.speed=Math.hypot(o.x,o.y*.12,o.z),this.localSpeed=h.z;const d=Math.hypot(o.x,o.z);this.forwardHoldTime=i?this.forwardHoldTime+t:0;const p=i&&(s||u),_=p&&this.forwardHoldTime<.32&&d<8;p?!this.wasBurnout&&!_&&d>=Ja&&(this.burnoutBlocked=!0):this.burnoutBlocked=!1;const g=p&&!this.burnoutBlocked&&(_||d<Ja&&Math.abs(this.localSpeed)<Ja),m=this.wasBurnout&&d<4.2,x=p&&(g||m),M=e.actions.boost&&!x&&!e.actions.handbrake,S=!x&&i&&(u||s&&this.localSpeed>.8),E=ut.clamp(d/52,0,1),T=ut.clamp((a?1:0)+(l?-1:0)+ut.clamp(-n.x,-1,1),-1,1),P=ut.lerp(.56,.22,E)*(c?1.22:1),v=T*P;this.steering+=(v-this.steering)*Math.min(1,t*(c?10.5:7.8));const b=x?1:S?0:i?1:s?-.58:0,U=b===0?4.4:6.6;this.throttle+=(b-this.throttle)*Math.min(1,t*U);const C=(M?102:68)*(f.topSpeedFactor??1),O=this.throttle>=0?C:18,B=Math.max(0,Math.abs(this.localSpeed)-O),G=ut.clamp(Math.abs(this.localSpeed)/O,0,1.25),k=this.throttle>0&&this.localSpeed<8?1.62:1;let V=this.throttle>=0?x?920:M?1080:650:178;V*=f.engineFactor??1;let Z=this.throttle*V*k*(1-Math.min(.82,G*.72));Z/=1+B*.36,M&&i&&d>3&&this.groundedWheels>1&&this.applyHeldBoost(t,o);const j=!x&&(i&&this.localSpeed<-1.4||s&&this.localSpeed>1.4);let ae=u?Vi:.08,ce=u?Vi:.08;j&&(ae=Math.max(ae,Vi),ce=Math.max(ce,Vi)),S&&(ae=Math.max(ae,Vi),ce=Math.max(ce,Vi),Z=0),c&&(ce=Math.max(ce,wv),Z=0),x&&(ae=Math.max(ae,58),ce=Math.max(ce,5.5),Z*=1.2,this.burnoutCharge=Math.min(1.35,this.burnoutCharge+t),this.applyBurnoutHold(t));const de=this.wasBurnout&&!x&&i&&this.burnoutCharge>.22&&this.wheelieCooldown<=0;!i&&!s&&this.speed<1.8&&(ae=4.2,ce=4.2);for(let qe=0;qe<rn.length;qe+=1){const Ze=rn[qe].front,$=!Ze;this.controller.setWheelSteering(qe,Ze?this.steering:0),this.controller.setWheelBrake(qe,$?ce:ae),this.controller.setWheelEngineForce(qe,$?Z:0),this.controller.setWheelFrictionSlip(qe,this.getWheelSlip(Ze,c,M,x,f)),this.controller.setWheelSideFrictionStiffness(qe,this.getWheelSideFriction(Ze,c,x,f))}this.controller.updateVehicle(Math.min(t,1/45)),this.updateContactState(),de&&this.launchWheelie(),this.applyDriftAssist(T,c,t),this.stabilizeOnGround(c,T),this.applyAeroGrip(t,c),this.settleDriveNoise(T,i||s,t),this.applyStuckRecovery({forward:i,reverse:s,rawSteer:T},t),this.limitChaos(),this.boostCooldown=Math.max(0,this.boostCooldown-t),this.wheelieCooldown=Math.max(0,this.wheelieCooldown-t),this.wheelieTimer=Math.max(0,this.wheelieTimer-t),!x&&!de&&(this.burnoutCharge=Math.max(0,this.burnoutCharge-t*1.6));const Ne=f.audioId||f.id||"road";return this.driveState={boost:M,handbrake:c,throttle:this.throttle,burnout:x,wheelie:this.wheelieTimer>0,wheelieLaunch:de,burnoutCharge:this.burnoutCharge,surface:Ne,roadHierarchy:f.roadHierarchy||null,slip:x?1:c&&this.speed>5?ut.clamp(this.speed/24,0,1):0},this.wasBurnout=x,{boost:M,handbrake:c,burnout:x,wheelie:this.wheelieTimer>0,wheelieLaunch:de,grounded:this.groundedWheels>1}}updateContactState(){this.groundedWheels=0;for(let e=0;e<rn.length;e+=1)this.controller.wheelIsInContact(e)&&(this.groundedWheels+=1)}jump(e=6.2){return this.groundedWheels<2?!1:(this.body.applyImpulse({x:0,y:e*this.body.mass(),z:0},!0),this.body.applyTorqueImpulse({x:.08*this.body.mass(),y:0,z:0},!0),!0)}boost(e,t=18){if(this.boostCooldown>0)return!1;const n=this.body.mass();return this.body.applyImpulse({x:e.x*t*n,y:.08*n,z:e.z*t*n},!0),this.boostCooldown=.62,!0}flipRecovery(){const e=this.body.rotation();if(new R(0,1,0).applyQuaternion(new pt(e.x,e.y,e.z,e.w)).y>.22)return!1;const n=this.body.mass();return this.body.applyImpulse({x:0,y:4.8*n,z:0},!0),this.body.applyTorqueImpulse({x:2.8*n,y:0,z:1.6*n},!0),!0}limitChaos(){const e=this.body.linvel(),t=this.groundedWheels>1?this.wheelieTimer>0?6.8:5.4:10;e.y>t&&this.body.setLinvel({x:e.x,y:t,z:e.z},!0);const n=this.body.angvel(),i=this.wheelieTimer>0?4.8:2.4;this.body.setAngvel({x:ut.clamp(n.x,-i,i),y:ut.clamp(n.y,-4.2,4.2),z:ut.clamp(n.z,-2.4,2.4)},!0)}stabilizeOnGround(e=!1,t=0){if(this.groundedWheels<2)return;const n=this.body.angvel(),i=this.body.rotation(),s=new R(0,1,0).applyQuaternion(new pt(i.x,i.y,i.z,i.w)),a=this.wheelieTimer>0,l=this.body.mass()*(a?.16:e?.5:.76);this.body.applyTorqueImpulse({x:(-n.x*(a?.18:.68)-s.z*(a?.12:.96))*l,y:-n.y*this.body.mass()*(e?.006:Math.abs(t)<.08?.035:.016),z:(-n.z*.68+s.x*.96)*l},!0)}applyAeroGrip(e,t=!1){if(this.groundedWheels<2||this.wheelieTimer>0)return;const n=this.body.mass(),i=Math.min(2.45,.48+this.speed*.032)*n*(t?.78:1);this.body.applyImpulse({x:0,y:-i*Math.min(1,e*60)*.022,z:0},!0)}getWheelSlip(e,t,n,i,s=Hi){const a=s.forwardGrip??1;return i?(e?1.55:.58)*a:t?(e?1.7:.86)*a:(n?2.18:1.94)*a}getWheelSideFriction(e,t,n,i=Hi){const s=i.sideGrip??1;return n?(e?11.2:1.45)*s:t?(e?8.4:2.35)*s:(e?10.2:9.4)*s}getLocalVelocity(e){const t=this.body.rotation(),n=new pt(t.x,t.y,t.z,t.w).invert();return new R(e.x,e.y,e.z).applyQuaternion(n)}getForwardVector(){const e=this.body.rotation(),t=new R(0,0,1).applyQuaternion(new pt(e.x,e.y,e.z,e.w));return t.y=0,t.lengthSq()<1e-4?new R(0,0,1):t.normalize()}applyHeldBoost(e,t){const n=this.body.mass(),i=new R(t.x,0,t.z),s=i.lengthSq()>5?i.normalize():this.getForwardVector(),a=n*.46*Math.min(1,e*60);this.body.applyImpulse({x:s.x*a,y:-.01*n,z:s.z*a},!0)}applyBurnoutHold(e){if(this.groundedWheels<2)return;const t=this.body.linvel(),n=Math.pow(.18,Math.min(1,e*9));this.body.setLinvel({x:t.x*n,y:t.y,z:t.z*n},!0);const i=this.body.angvel();this.body.setAngvel({x:i.x*.76,y:i.y*.74,z:i.z*.76},!0)}launchWheelie(){if(this.groundedWheels<2)return!1;const e=ut.clamp(this.burnoutCharge/1.2,.24,1),t=this.body.mass(),n=this.getForwardVector(),i=this.body.rotation(),s=new R(1,0,0).applyQuaternion(new pt(i.x,i.y,i.z,i.w)).normalize();return this.body.applyImpulse({x:n.x*t*(4.4+e*8.8),y:t*(.34+e*.34),z:n.z*t*(4.4+e*8.8)},!0),this.body.applyTorqueImpulse({x:s.x*-t*(1.55+e*2.75),y:s.y*-t*(1.55+e*2.75),z:s.z*-t*(1.55+e*2.75)},!0),this.wheelieTimer=.92+e*.42,this.wheelieCooldown=.85,this.burnoutCharge=0,!0}applyDriftAssist(e,t,n){if(!t||this.groundedWheels<2||Math.abs(e)<.12||this.speed<5)return;const i=this.body.mass(),s=Math.min(1,n*60),a=this.getLocalVelocity(this.body.linvel()),l=Math.abs(Math.atan2(a.x,Math.abs(a.z))),c=ut.clamp(1-l/Tv,0,1);this.body.applyTorqueImpulse({x:0,y:e*i*Ev*c*s,z:0},!0)}settleDriveNoise(e,t,n){if(this.groundedWheels<3||this.wheelieTimer>0)return;const i=this.body.angvel(),s=t&&Math.abs(e)<.08,a=s?Math.pow(.18,Math.min(1,n*5.2)):Math.pow(.42,Math.min(1,n*2.4)),l=Math.pow(.28,Math.min(1,n*4.5)),c={x:Math.abs(i.x)<.045?0:i.x*l,y:s&&Math.abs(i.y)<.75?0:i.y*a,z:Math.abs(i.z)<.045?0:i.z*l};this.body.setAngvel(c,!0)}applyStuckRecovery(e,t){if(!(e.forward||e.reverse)||this.groundedWheels<2||this.speed>1.15){this.stuckTimer=0;return}if(this.stuckTimer+=t,this.stuckTimer<.48)return;const i=this.body.mass(),s=this.getForwardVector().multiplyScalar(e.forward?1:-1);this.body.applyImpulse({x:s.x*i*.7,y:i*.06,z:s.z*i*.7},!0),Math.abs(e.rawSteer)>.12&&this.body.applyTorqueImpulse({x:0,y:-e.rawSteer*i*.42,z:0},!0),this.stuckTimer=.24}resetTransientState(){this.burnoutCharge=0,this.wasBurnout=!1,this.burnoutBlocked=!1,this.wheelieTimer=0,this.wheelieCooldown=0,this.stuckTimer=0,this.boostCooldown=0,this.forwardHoldTime=0,this.driveState={boost:!1,handbrake:!1,throttle:this.throttle,slip:0,burnout:!1,wheelie:!1,surface:this.surface?.audioId||this.surface?.id||"road"}}}function Yu(r,{namePrefix:e="StaticBatch",shouldSkip:t=()=>!1,pruneEmpty:n=!0,cellSize:i=0,getBatchLabel:s=null}={}){r.updateMatrixWorld(!0);const a=new De().copy(r.matrixWorld).invert(),l=new Map,c=[],u=new Set;r.traverse(h=>{if(h===r||!h.isMesh||!h.geometry||Array.isArray(h.material)||t(h))return;const d=h.geometry.clone();d.applyMatrix4(h.matrixWorld),d.applyMatrix4(a);const p=Lv(d,i);u.add(p);const _=`${Nv(h.material)}:${Dv(d)}:${h.renderOrder||0}:${p}`,g=Cv(s?.(h)||h.userData?.batchLabel||"");l.has(_)||l.set(_,{material:h.material,renderOrder:h.renderOrder||0,geometries:[],labels:new Map});const m=l.get(_);m.geometries.push(d),g&&m.labels.set(g,(m.labels.get(g)||0)+1),c.push(h)});for(const h of c)h.parent?.remove(h);let f=0;for(const h of l.values()){const d=h.geometries.length===1?h.geometries[0]:ra(h.geometries,!1);if(!d)continue;const p=new lt(d,h.material),_=Rv(h.labels);p.name=_?`${e}_${_}_${f}`:`${e}_${f}`,p.renderOrder=h.renderOrder,p.castShadow=!1,p.receiveShadow=!0,r.add(p),f+=1}const o=n?Pv(r):0;return r.userData.staticBatchStats={batches:f,mergedMeshes:c.length,prunedEmptyGroups:o,cells:u.size},f}function Rv(r){let e="",t=0;for(const[n,i]of r.entries())i<=t||(e=n,t=i);return e}function Cv(r){return String(r||"").replace(/[^a-z0-9_]+/gi,"_").replace(/^_+|_+$/g,"").slice(0,64)}function Pv(r){const e=[];r.traverse(n=>{n!==r&&!n.isMesh&&!n.isLight&&!n.isCamera&&e.push(n)});let t=0;for(let n=e.length-1;n>=0;n-=1){const i=e[n];i.children.length>0||Iv(i)||(i.parent?.remove(i),t+=1)}return t}function Iv(r){const e=r.name||"";return/^(SetPiece_|STUNT_|Shoreline_|Env|VIS_|PHY_|SPAWN_|ZONE_|Wheel|Life_|VehicleModel|SecurityScannerGate|SetPieceBeacon)/.test(e)}function Lv(r,e){if(!e)return"all";r.computeBoundingSphere();const t=r.boundingSphere?.center;return t?`${Math.floor(t.x/e)}:${Math.floor(t.z/e)}`:"all"}function Dv(r){const e=Object.entries(r.attributes).map(([t,n])=>`${t}:${n.itemSize}:${n.normalized?1:0}:${n.array?.constructor?.name||"array"}`).sort().join("|");return`${r.index?"indexed":"plain"}:${e}`}function Nv(r){return[r.type,r.color?.getHexString?.()||"",r.emissive?.getHexString?.()||"",r.emissiveIntensity??"",r.roughness??"",r.metalness??"",r.opacity??1,r.transparent?1:0,r.depthWrite?1:0,r.side??on,r.vertexColors?1:0,r.alphaTest??0,r.polygonOffset?1:0,r.polygonOffsetFactor??0,r.polygonOffsetUnits??0,Fv(r.map)].join(":")}function Fv(r){return r?r.source?.uuid||r.image?.src||r.uuid:""}const Xe={sun:new le(16764838),sunStrength:1.25,shade:new le(9209564),shadeStrength:.75,sunDirection:new R(-184,96,-158).normalize(),skyZenith:new le(2105692),skyUpper:new le(8014484),skyHorizon:new le(16091758),skyLow:new le(16759178),sunDisk:new le(16765594),fog:new le(11565724),fogNear:90,fogFar:520,seaDeep:new le(2372735),seaShallow:new le(4032180),seaHorizon:new le(13074326),seaGlint:new le(16767400),seaFoam:new le(16770770),lamp:new le(16757866)},Ps=45,Oh=220,Uv="0.94",eo={sun:{value:Xe.sun.clone().multiplyScalar(Xe.sunStrength)},shade:{value:Xe.shade.clone().multiplyScalar(Xe.shadeStrength)},core:{value:new Ee(-.2,.25)}};class Ov{constructor(e){this.sun=new Uu(16777215,0),this.sun.castShadow=!0,this.sun.shadow.mapSize.set(2048,2048),this.sun.shadow.camera.left=-Ps,this.sun.shadow.camera.right=Ps,this.sun.shadow.camera.top=Ps,this.sun.shadow.camera.bottom=-Ps,this.sun.shadow.camera.near=1,this.sun.shadow.camera.far=Oh*2,this.sun.shadow.bias=-6e-4,this.sun.shadow.normalBias=.12,this.sun.shadow.radius=2.5,this.across=new R().crossVectors(new R(0,1,0),Xe.sunDirection).normalize(),this.upMap=new R().crossVectors(Xe.sunDirection,this.across).normalize(),this.centre=new R,e.add(this.sun,this.sun.target),e.background=Xe.skyHorizon.clone(),e.fog=new Pl(Xe.fog.clone(),Xe.fogNear,Xe.fogFar),this.follow(new R)}follow(e){const t=Ps*2/this.sun.shadow.mapSize.x;this.centre.set(e.x,0,e.z);const n=Math.round(this.centre.dot(this.across)/t)*t,i=Math.round(this.centre.dot(this.upMap)/t)*t,s=this.centre.dot(Xe.sunDirection);this.sun.target.position.copy(this.across).multiplyScalar(n).addScaledVector(this.upMap,i).addScaledVector(Xe.sunDirection,s),this.sun.position.copy(this.sun.target.position).addScaledVector(Xe.sunDirection,Oh)}}function In(r){if(!r||r.userData.eveningShading)return r;r.userData.eveningShading=!0;const e=r.onBeforeCompile,t=r.customProgramCacheKey.bind(r)();return r.onBeforeCompile=(n,i)=>{e.call(r,n,i),n.uniforms.uEveningSun=eo.sun,n.uniforms.uEveningShade=eo.shade,n.uniforms.uEveningCore=eo.core;const s=n.fragmentShader.replace("#include <shadowmap_pars_fragment>",`#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
uniform vec3 uEveningSun;
uniform vec3 uEveningShade;
uniform vec2 uEveningCore;`),a=s.replace(/vec3 outgoingLight = ([^;]+);/,(l,c)=>`
	float eveningFacing = 1.0;
	#if NUM_DIR_LIGHTS > 0
		eveningFacing = dot( normal, directionalLights[ 0 ].direction );
	#endif
	float eveningShadeAmount = max( 1.0 - smoothstep( uEveningCore.x, uEveningCore.y, eveningFacing ), 1.0 - getShadowMask() );
	vec3 outgoingLight = mix( diffuseColor.rgb * uEveningSun, diffuseColor.rgb * uEveningShade, eveningShadeAmount ) + ( ${c} );
	// A lit surface never reaches the brightness at which the bloom pass makes things glow, however many lamps
	// shine on it: glow belongs to lanterns and lit windows. Without this a pale wall in the headlights burns white.
	outgoingLight *= min( 1.0, ${Uv} / max( dot( outgoingLight, vec3( 0.299, 0.587, 0.114 ) ), 0.0001 ) );`);if(a===s||s===n.fragmentShader)throw new Error(`Evening shading could not be added to the material "${r.name||r.type}".`);n.fragmentShader=a},r.customProgramCacheKey=()=>`${t}|evening`,r.needsUpdate=!0,r}const Bv=""+new URL("sabre-turbo.glb",import.meta.url).href,Yl={standing:.25,bodyOffset:-.873},Bh=new R(0,1,0),Ji={warm_round_headlight_glass:{colour:new le(16769712),brightness:3.6},flush_red_tail_lamp:{colour:new le(16720914),brightness:1.8},flush_amber_marker_lamp:{colour:new le(16747036),brightness:2.2}},kv=6,zv=.3,ii={from:[0,4.6,1.5],at:[0,-.9,17],strength:200,reach:48,halfAngle:.4,softEdge:1,fade:1},Pr=new R(...sl.landing.respawn.position),cl=Yl.bodyOffset,kh=Yl.standing+.03,zh=Yl.standing-.06,Gh=.12,hl=.08,dn=cl+hl,Gv=8,Vv=9,Hv=-.58,Vh=0,ri={id:"road",drag:1,dustColor:7299664,skidColor:1446928,skidMarks:!0,roughnessFeedback:0},Wv=["road","avenue-road","plaza-road","security-road","stunt-road","dirt-road","bridge-road","grass","sand","shore","water"],to=new Set(["grass","sand","shore","dirt-road"]),Xv=new Set(["WheelFrontLeft","WheelFrontRight","WheelRearLeft","WheelRearRight"]),$u=[{index:0,rootName:"WheelFrontLeft"},{index:1,rootName:"WheelFrontRight"},{index:2,rootName:"WheelRearLeft"},{index:3,rootName:"WheelRearRight"}];class qv{constructor({scene:e,physics:t,achievements:n,audio:i,world:s}){this.scene=e,this.physics=t,this.achievements=n,this.audio=i,this.world=s,this.RAPIER=t.RAPIER,this.group=new Ft,this.group.name="Vehicle",this.modelRoot=new Ft,this.modelRoot.position.y=cl,this.group.add(this.modelRoot),this.wheels=[],this.frontWheels=[],this.wheelVisuals=[],this.speed=0,this.lastPosition=Pr.clone(),this.poseBeforeStep={position:new R,rotation:new pt,known:!1},this.newestRotation=new pt,this.visualRumbleTime=0,this.surface=ri,this.airborneTime=0,this.wasAirborne=!1,this.lastAirborneVerticalSpeed=0,this.lastLandingAt=-1/0,this.lastLandingIntensity=0,this.surfaceDustAccumulator=0,this.handbrakeAudioCooldown=0,this.surfaceAudioCooldown=0,this.lastAudioState={boost:!1,burnout:!1,wheelie:!1,handbrake:!1,surface:ri.id},this.surfaceTrailDustCounter=Wi(),this.surfaceDragEvents=Wi(),this.effectDummy=new je,this.wheelContact=new R,this.lightDummy=new je,this.effectColor=new le,this.effectPools={},this.lightGlowSpecs=[],this.effectTotals={trail:0,smoke:0,boost:0,skid:0,landingDust:0,burnoutSmoke:0,wheelieSmoke:0,surfaceDustSmoke:0,surfaceTrail:Wi(),surfaceSmoke:Wi(),surfaceSkid:Wi()},this.trailGeometry=new rs(.08,8,5),this.smokeGeometry=new rs(.16,10,6),this.skidGeometry=new Cn(.26,.012,2.2),this.boostGeometry=new Ul(.18,.9,8),this.createBody(),this.createContactShadow(),this.createLights(),this.createEffectPools(),this.ready=this.loadVehicleModel(),this.scene.add(this.group),this.respawn()}setSurface(e){this.surface=e?{...ri,...e}:ri,this.controller?.setSurface(this.surface)}createBody(){const e=this.RAPIER.RigidBodyDesc.dynamic().setTranslation(Pr.x,Pr.y,Pr.z).setCanSleep(!1).setLinearDamping(.34).setAngularDamping(1.85);this.body=this.physics.world.createRigidBody(e);const t=this.RAPIER.ColliderDesc.cuboid(1.12,.25,2.42).setDensity(1.42).setFriction(1).setRestitution(.01);t.setTranslation(0,-.2,-.02),this.physics.world.createCollider(t,this.body);const n=this.RAPIER.ColliderDesc.cuboid(.96,.16,1.78).setDensity(3.35).setFriction(1.05).setRestitution(0).setCollisionGroups(Vh).setSolverGroups(Vh);n.setTranslation(0,Hv,-.12),this.physics.world.createCollider(n,this.body);const i=this.RAPIER.ColliderDesc.cuboid(.64,.18,.62).setDensity(.12).setFriction(.72).setRestitution(.02);i.setTranslation(0,.3,-.1),this.physics.world.createCollider(i,this.body);const s=this.RAPIER.ColliderDesc.cuboid(.9,.12,.36).setDensity(.01).setFriction(.1).setRestitution(0);s.setTranslation(0,-.42,-2.8),this.physics.world.createCollider(s,this.body),this.body.setAdditionalMassProperties(6.4,{x:0,y:-.66,z:-.14},{x:5,y:4.6,z:5.9},{x:0,y:0,z:0,w:1},!0),this.controller=new Av({physics:this.physics,body:this.body})}createContactShadow(){const e=document.createElement("canvas");e.width=64,e.height=64;const t=e.getContext("2d"),n=t.createRadialGradient(32,32,4,32,32,32);n.addColorStop(0,"rgb(255, 255, 255)"),n.addColorStop(.62,"rgb(215, 215, 215)"),n.addColorStop(1,"rgb(0, 0, 0)"),t.fillStyle=n,t.fillRect(0,0,64,64);const i=new Ke({color:1182250,alphaMap:new Fl(e),transparent:!0,opacity:.7,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-8,polygonOffsetUnits:-8});this.contactShadow=new lt(new Yn(4.3,7.8).rotateX(-Math.PI/2),i),this.groundNormal=new R,this.shadowTurn=new pt,this.contactShadow.name="VehicleContactShadow",this.contactShadow.renderOrder=5,this.scene.add(this.contactShadow)}createLights(){this.brakeLights=[],this.reverseLights=[],this.boostLights=[],this.headlightsOn=!0,this.headlightBeam=new Fu(Xe.lamp,ii.strength,ii.reach,ii.halfAngle,ii.softEdge,ii.fade),this.headlightBeam.position.set(...ii.from),this.headlightBeam.target.position.set(...ii.at),this.group.add(this.headlightBeam,this.headlightBeam.target);for(const e of[-.64,.64]){const t=new Gr(16722720,.35,7,2);t.position.set(e,.58+dn,-2.62);const n=new Gr(14678015,0,5,2);n.position.set(e*.72,.5+dn,-2.66);const i=new Gr(16747578,0,10,2);i.position.set(e*.55,.3+dn,-2.9),this.brakeLights.push(t),this.reverseLights.push(n),this.boostLights.push(i),this.group.add(t,n,i)}this.createVisibleLightGlows(),this.writeVisibleLightGlows({braking:!1,reversing:!1,boost:!1,wheelie:!1,burnout:!1})}createVisibleLightGlows(){const e=new js(1,22),t=new Ke({color:16777215,vertexColors:!0,transparent:!0,opacity:.74,depthWrite:!1,blending:Gs});t.forceSinglePass=!0,this.lightGlowSpecs=[{id:"headlight-left",type:"headlight",color:16773316,position:[-.56,.62+dn,2.72],scale:[.22,.12,1],rotationY:0},{id:"headlight-right",type:"headlight",color:16773316,position:[.56,.62+dn,2.72],scale:[.22,.12,1],rotationY:0},{id:"brake-left",type:"brake",color:16722720,position:[-.64,.57+dn,-2.62],scale:[.19,.12,1],rotationY:Math.PI},{id:"brake-right",type:"brake",color:16722720,position:[.64,.57+dn,-2.62],scale:[.19,.12,1],rotationY:Math.PI},{id:"reverse-left",type:"reverse",color:14678015,position:[-.38,.5+dn,-2.67],scale:[.11,.075,1],rotationY:Math.PI},{id:"reverse-right",type:"reverse",color:14678015,position:[.38,.5+dn,-2.67],scale:[.11,.075,1],rotationY:Math.PI},{id:"boost-left",type:"boost",color:16747578,position:[-.42,.3+dn,-2.9],scale:[.16,.16,1],rotationY:Math.PI},{id:"boost-right",type:"boost",color:16747578,position:[.42,.3+dn,-2.9],scale:[.16,.16,1],rotationY:Math.PI}],this.lightGlowMesh=new _n(e,t,this.lightGlowSpecs.length),this.lightGlowMesh.name="VehicleVisibleLightGlows",this.lightGlowMesh.frustumCulled=!1,this.lightGlowMesh.renderOrder=13;for(let n=0;n<this.lightGlowSpecs.length;n+=1)this.lightGlowMesh.setColorAt(n,this.effectColor.setHex(this.lightGlowSpecs[n].color));this.lightGlowMesh.instanceColor&&(this.lightGlowMesh.instanceColor.needsUpdate=!0),this.group.add(this.lightGlowMesh)}createEffectPools(){this.effectPools={trail:this.createEffectPool({name:"VehicleFX_TrailParticles",geometry:this.trailGeometry,capacity:96,opacity:.2,depthWrite:!1}),smoke:this.createEffectPool({name:"VehicleFX_SmokeParticles",geometry:this.smokeGeometry,capacity:120,opacity:.26,depthWrite:!1}),boost:this.createEffectPool({name:"VehicleFX_BoostFlames",geometry:this.boostGeometry,capacity:48,opacity:.52,depthWrite:!1}),skid:this.createEffectPool({name:"VehicleFX_SkidMarks",geometry:this.skidGeometry,capacity:96,opacity:.22,depthWrite:!1})}}createEffectPool({name:e,geometry:t,capacity:n,opacity:i,depthWrite:s}){const a=new Ke({color:16777215,vertexColors:!0,transparent:!0,opacity:i,depthWrite:s}),l=new _n(t,a,n);l.name=e,l.frustumCulled=!1,l.renderOrder=9;const c=Array.from({length:n},()=>({active:!1,life:0,maxLife:1,position:new R,velocity:new R,quaternion:new pt,scale:1,stretch:new R(1,1,1),growth:0,gravity:0,fadeScale:!0}));for(let u=0;u<n;u+=1)this.hideEffectInstance(l,u),l.setColorAt(u,this.effectColor.setHex(16777215));return l.instanceMatrix.needsUpdate=!0,l.instanceColor&&(l.instanceColor.needsUpdate=!0),l.count=0,this.scene.add(l),{mesh:l,items:c,cursor:0,activeCount:0}}async loadVehicleModel(){const e=await new ql().loadAsync(Bv);this.installVehicleModel(e.scene)}installVehicleModel(e){Yv(e),this.modelRoot.clear(),this.lampMaterials={},e.name="VehicleModel_SabreTurboGLB";const t=new Map;e.traverse(n=>{if(n.isMesh){n.castShadow=!0,n.receiveShadow=!1,n.material=Ku(n.material,t,n.name);for(const i of[n.material].flat())i.name in Ji?this.lampMaterials[i.name]=i:In(i);n.material?.transparent&&(n.renderOrder=7)}}),Yu(e,{namePrefix:"VehicleBody_batch",shouldSkip:Zv}),ey(e),Jv(e),e.traverse(n=>{n.isMesh&&n.name.startsWith("VehicleBody_batch")&&(n.castShadow=!0,n.receiveShadow=!1),n.isMesh&&(n.renderOrder=n.material?.transparent?Vv:Gv)}),this.modelRoot.add(e),this.wheels=[],this.frontWheels=[],this.wheelVisuals=[],e.traverse(n=>{n.name.startsWith("WheelSpin")&&this.wheels.push(n),n.name.startsWith("WheelFront")&&this.frontWheels.push(n)}),this.captureWheelVisuals(e)}update(e,t){const n=this.body.translation();if(n.y<-12||Math.abs(n.x)>sn+18||Math.abs(n.z)>sn+18){this.respawn();return}const i=this.body.rotation();this.poseBeforeStep.position.set(n.x,n.y,n.z),this.poseBeforeStep.rotation.set(i.x,i.y,i.z,i.w),this.poseBeforeStep.known=!0;const s=this.controller.update(e,t),a=this.surface||ri;this.speed=this.controller.speed,this.updateLandingFeedback(t,a),this.updateDrivingAudio(s,a,t),s.boost&&this.controller.speed>3&&this.achievements.unlock("boost"),e.consume("jump")&&(this.controller.jump()?(this.achievements.unlock("jump"),this.audio.click(760)):this.controller.flipRecovery()&&this.audio.click(480)),e.consume("respawn")&&this.respawn(),e.consume("lights")&&this.toggleHeadlights(),this.applySurfaceDrag(a,t),this.trackDistance(),this.syncModel(),this.updateVehicleLights(e,s),this.updateVisualRumble(t),this.updateWheelVisuals(t),this.updateTrails(t),s.burnout&&this.spawnRearSmoke(!0,a),s.wheelie&&this.controller.speed>4&&this.spawnRearSmoke(!1,a),s.boost&&this.controller.speed>8&&this.spawnBoostFlame(),!(Xi(a)==="water")&&(this.controller.speed>10||s.handbrake&&this.controller.speed>4)&&this.spawnTrail(s.boost,s.handbrake,a),this.updateSurfaceDust(t,a)}postPhysics(e=1){this.syncModel(),this.updateVisualRumble(0),this.updateWheelSuspensionVisuals(),this.poseBeforeStep.known&&e<1&&(this.newestRotation.copy(this.group.quaternion),this.group.position.lerpVectors(this.poseBeforeStep.position,this.group.position,e),this.group.quaternion.copy(this.poseBeforeStep.rotation).slerp(this.newestRotation,e)),this.updateContactShadow()}updateContactShadow(){const e=this.world.island,t=this.group.position,n=e.heightAt(t.x,t.z),i=-(rn[0].y-ll-ol),s=Math.max(0,t.y-n-i);this.groundNormal.set(e.heightAt(t.x-1,t.z)-e.heightAt(t.x+1,t.z),2,e.heightAt(t.x,t.z-1)-e.heightAt(t.x,t.z+1)).normalize(),this.contactShadow.quaternion.setFromUnitVectors(Bh,this.groundNormal).multiply(this.shadowTurn.setFromAxisAngle(Bh,this.heading)),this.contactShadow.position.set(t.x,n+.01,t.z);const a=e.depthAt(t.x,t.z)>.03;this.contactShadow.material.opacity=a?0:.7*Math.max(0,1-s/1.5)}idleDampen(){const e=this.body.linvel();this.body.setLinvel({x:e.x*.94,y:e.y,z:e.z*.94},!0),this.syncModel()}trackDistance(){const e=this.position,t=e.distanceTo(this.lastPosition);t<6&&this.achievements.addDistance(t),this.lastPosition.copy(e)}applySurfaceDrag(e,t){if(!e||e.drag>=1||this.controller.groundedWheels<2)return;const n=Math.pow(e.drag,Math.min(2,t*60)),i=this.body.linvel();Math.hypot(i.x,i.z),this.body.setLinvel({x:i.x*n,y:i.y,z:i.z*n},!0);const s=Xi(e);this.surfaceDragEvents[s]=(this.surfaceDragEvents[s]||0)+1}updateSurfaceDust(e,t){const n=Xi(t),i=n==="shore"?5.5:n==="dirt-road"?6.4:8;if(!t||!to.has(n)||this.controller.groundedWheels<1||this.controller.speed<i){this.surfaceDustAccumulator=Math.min(this.surfaceDustAccumulator,.5);return}const s=n==="shore"?1.45:n==="sand"?1.15:n==="dirt-road"?1.25:1;for(this.surfaceDustAccumulator+=e*ut.clamp(this.controller.speed/8,.85,3.6)*s;this.surfaceDustAccumulator>=1;)this.surfaceDustAccumulator-=1,this.spawnRearSmoke(!1,t,.64,"surface")}updateDrivingAudio(e,t,n){if(!this.audio)return;this.handbrakeAudioCooldown=Math.max(0,this.handbrakeAudioCooldown-n),this.surfaceAudioCooldown=Math.max(0,this.surfaceAudioCooldown-n);const i=Ir(t),s=Kv(i),a=this.controller.speed||0,l=e.slip||0;e.boost&&!this.lastAudioState.boost&&a>3&&this.audio.boostBurst?.(ut.clamp(a/42,.55,1.35)),e.burnout&&!this.lastAudioState.burnout&&this.audio.burnout?.(ut.clamp(.75+(e.burnoutCharge||0)*.5,.75,1.4)),(e.wheelieLaunch||e.wheelie)&&!this.lastAudioState.wheelie&&this.audio.wheelie?.(ut.clamp(.85+a/58,.85,1.35)),e.handbrake&&a>6&&(!this.lastAudioState.handbrake||this.handbrakeAudioCooldown<=0)&&(this.audio.tireSqueal?.(ut.clamp(Math.max(l,a/26),.45,1.25)),this.handbrakeAudioCooldown=.38),s!==this.lastAudioState.surface&&a>4.5&&this.controller.groundedWheels>0&&this.surfaceAudioCooldown<=0&&(this.audio.surfaceRumble?.(s,a),this.surfaceAudioCooldown=s==="water"||s==="shore"?.34:.24),this.lastAudioState.boost=!!e.boost,this.lastAudioState.burnout=!!e.burnout,this.lastAudioState.wheelie=!!(e.wheelieLaunch||e.wheelie),this.lastAudioState.handbrake=!!e.handbrake,this.lastAudioState.surface=s}updateLandingFeedback(e,t){const n=this.controller.groundedWheels>=2,i=this.body.linvel();if(!n){this.airborneTime+=e,this.wasAirborne=!0,this.lastAirborneVerticalSpeed=i.y;return}if(this.wasAirborne&&this.airborneTime>.08){const s=Math.abs(Math.min(0,this.lastAirborneVerticalSpeed)),a=ut.clamp(this.airborneTime*1.7+s*.14+this.speed*.004,.22,1.35);this.lastLandingAt=performance.now()*.001,this.lastLandingIntensity=a,this.spawnLandingDust(a,t),this.audio?.impact?.(a)}this.airborneTime=0,this.wasAirborne=!1,this.lastAirborneVerticalSpeed=i.y}syncModel(){const e=this.body.translation(),t=this.body.rotation();this.group.position.set(e.x,e.y,e.z),this.group.quaternion.set(t.x,t.y,t.z,t.w)}updateVisualRumble(e){this.visualRumbleTime+=e*(1+Math.min(3.2,this.speed*.035));const t=this.controller?.driveState||{},n=Xi(this.surface),i=this.surface?.roughnessFeedback||0,s=(to.has(n)||i>0)&&this.controller.groundedWheels>1?Math.min(.009,this.speed*(12e-5+i*16e-5)):0,a=t.burnout?.022:t.wheelie?.012:Math.min(.008,this.speed*12e-5),l=this.speed<1?.003:0,c=a+l+s,u=performance.now()*.001-this.lastLandingAt,f=u<.28?(1-u/.28)*this.lastLandingIntensity*.012:0,o=c+f;this.modelRoot.position.set(0,cl+Math.sin(this.visualRumbleTime*35)*o,0),this.modelRoot.rotation.set(Math.sin(this.visualRumbleTime*22)*o*.18,0,Math.sin(this.visualRumbleTime*29)*o*.12)}updateWheelVisuals(e){this.updateWheelSuspensionVisuals();for(const t of this.wheels)t.rotation.x+=this.controller.speed*e*4.2;for(const t of this.frontWheels)t.rotation.y=this.controller.steering}captureWheelVisuals(e){e.updateMatrixWorld(!0),this.wheelVisuals=$u.map(t=>{const n=e.getObjectByName(t.rootName);return n?{...t,root:n,parentY:n.parent.getWorldPosition(new R).y-e.getWorldPosition(new R).y,localBottomY:$v(n)}:null}).filter(Boolean)}updateWheelSuspensionVisuals(){const e=this.controller?.controller;if(!e||!this.wheelVisuals.length)return;this.group.updateMatrixWorld(!0);const t=this.modelRoot.position.y,n=this.wheelVisuals.map(d=>{const p=e.wheelIsInContact(d.index)?e.wheelContactPoint(d.index):null,_=p?this.group.worldToLocal(this.wheelContact.set(p.x,p.y,p.z)).y:rn[d.index].y-(ll+qu)-ol;return{visual:d,bottom:_,grounded:!!p,z:rn[d.index].z,front:rn[d.index].front}}),i=(d,p,_,g)=>(d.bottom-t-p+d.z*_)/g-d.visual.parentY-d.visual.localBottomY,s=d=>{const p=n.filter(g=>g.front===d&&g.grounded);if(!p.length)return null;const _=p.reduce((g,m)=>g+i(m,0,0,1),0)/p.length;return ut.clamp(_,zh,kh)-_},a=s(!0),l=s(!1),c=rn.find(d=>d.front).z,u=rn.find(d=>!d.front).z;let f=0,o=0;a!==null&&l!==null?(f=ut.clamp((a-l)/(c-u),-Gh,Gh),o=(c*f-a+u*f-l)/2):(a!==null||l!==null)&&(o=-(a??l));const h=Math.sqrt(1-f*f);this.modelRoot.position.y=t+o,this.modelRoot.rotation.x+=Math.asin(f);for(const d of n)d.visual.root.position.y=ut.clamp(i(d,o,f,h),zh,kh)}updateVehicleLights(e,t){const n=e.actions.brake||e.actions.handbrake||e.actions.backward&&this.controller.localSpeed>1,i=e.actions.backward&&this.controller.localSpeed<-.5;for(const[s,a]of Object.entries(this.lampMaterials||{})){const l=Ji[s];let c=this.headlightsOn?l.brightness:zv;s==="flush_red_tail_lamp"&&n&&(c=kv),a.color.copy(l.colour).multiplyScalar(c)}this.headlightBeam.intensity=this.headlightsOn?ii.strength:0;for(const s of this.brakeLights)s.intensity=n?2.2:t.burnout?1.1:.35,s.distance=n?10:6;for(const s of this.reverseLights)s.intensity=i?1.4:0;for(const s of this.boostLights)s.intensity=t.boost?2.4:t.wheelie?.8:0;this.writeVisibleLightGlows({braking:n,reversing:i,boost:t.boost,wheelie:t.wheelie,burnout:t.burnout})}toggleHeadlights(){return this.headlightsOn=!this.headlightsOn,this.audio?.click?.(this.headlightsOn?620:420),this.headlightsOn}writeVisibleLightGlows({braking:e,reversing:t,boost:n,wheelie:i,burnout:s}){if(!this.lightGlowMesh)return;const a=performance.now()*.001,l=1+Math.sin(a*18)*.08,c={headlight:this.headlightsOn?1:0,brake:e?1:s?.56:this.headlightsOn?.34:0,reverse:t?1:0,boost:n?1.18*l:i?.62*l:0};this.lightGlowSpecs.forEach((u,f)=>{this.writeLightInstance(this.lightGlowMesh,f,u,c[u.type]||0)}),this.lightGlowMesh.instanceMatrix.needsUpdate=!0}writeLightInstance(e,t,n,i){const s=Math.max(.001,i),a=n.position;this.lightDummy.position.set(a[0],a[1],a[2]),this.lightDummy.rotation.set(n.rotationX||0,n.rotationY||0,n.rotationZ||0),this.lightDummy.scale.set(n.scale[0]*s,n.scale[1]*s,n.scale[2]*s),this.lightDummy.updateMatrix(),e.setMatrixAt(t,this.lightDummy.matrix)}spawnTrail(e,t=!1,n=this.surface){const i=Ir(n),s=new R(0,.2,-2.6).applyQuaternion(this.group.quaternion).add(this.group.position);this.spawnEffect("trail",{position:new R(s.x+(Math.random()-.5)*.7,Math.max(.25,s.y),s.z+(Math.random()-.5)*.7),velocity:new R((Math.random()-.5)*.28,.16+Math.random()*.18,(Math.random()-.5)*.28),quaternion:this.group.quaternion,scale:e?1.42:t?1.18:.94,stretch:e?[1.2,1.2,1.8]:[1,1,1],growth:e?1.2:.9,life:e?.46:t?.38:.28,color:e?16751180:t?i.skidColor??13620431:i.dustColor??7299664})&&(this.recordSurfaceEffect("surfaceTrail",i),this.emitSurfaceTrailMist(i,e,t))}emitSurfaceTrailMist(e,t,n){const i=Xi(e);if(t||n||!to.has(i))return;this.surfaceTrailDustCounter[i]=(this.surfaceTrailDustCounter[i]||0)+1;const s=i==="shore"?6:i==="sand"?10:i==="dirt-road"?8:14;this.surfaceTrailDustCounter[i]%s===0&&this.spawnRearSmoke(!1,e,i==="shore"?.52:.48,"surface")}spawnRearSmoke(e=!1,t=this.surface,n=1,i=e?"burnout":"wheelie"){const s=Ir(t),a=e?Hh(s.dustColor??14604491,14604491,.58):Hh(s.dustColor??13222581,13222581,.42),l=[-.88,.88];for(const c of l){const f=new R(c,-.42,-1.78).applyQuaternion(this.group.quaternion).add(this.group.position);this.spawnEffect("smoke",{position:new R(f.x+(Math.random()-.5)*.36,Math.max(.2,f.y),f.z+(Math.random()-.5)*.36),velocity:new R((Math.random()-.5)*.38,.22+Math.random()*.22,(Math.random()-.5)*.38),quaternion:this.group.quaternion,scale:(e?1.25:.92)*n,stretch:[1,1,1],growth:e?1.75:1.25,gravity:.18,life:(e?.72:.42)*ut.lerp(.82,1,n),color:a})&&(this.recordSurfaceEffect("surfaceSmoke",s),e||i==="burnout"?this.effectTotals.burnoutSmoke+=1:i==="surface"?this.effectTotals.surfaceDustSmoke+=1:this.effectTotals.wheelieSmoke+=1)}}spawnBoostFlame(){for(const e of[-.48,.48]){const n=new R(e,-.35,-2.74).applyQuaternion(this.group.quaternion).add(this.group.position),i=this.group.quaternion.clone();i.multiply(new pt().setFromAxisAngle(new R(1,0,0),Math.PI/2)),this.spawnEffect("boost",{position:n,velocity:new R((Math.random()-.5)*.12,.06,(Math.random()-.5)*.12),quaternion:i,scale:1,stretch:[1,1.28,1],growth:2.3,life:.18,color:16751180})}}spawnLandingDust(e,t=this.surface){const n=Ir(t),i=Math.min(8,Math.max(3,Math.round(3+e*4)));for(let s=0;s<i;s+=1){const a=s/i*Math.PI*2+Math.random()*.25,l=.55+Math.random()*1.2;this.spawnEffect("smoke",{position:new R(this.group.position.x+Math.cos(a)*l,Math.max(.22,this.group.position.y-.72),this.group.position.z+Math.sin(a)*l),velocity:new R(Math.cos(a)*(.34+e*.24),.18+Math.random()*.22,Math.sin(a)*(.34+e*.24)),quaternion:this.group.quaternion,scale:.8+e*.45+Math.random()*.35,stretch:[1,.75,1],growth:1.1,gravity:.12,life:.34+e*.16,color:n.dustColor??13945014})&&(this.effectTotals.landingDust+=1,this.recordSurfaceEffect("surfaceSmoke",n))}}updateTrails(e){this.updateEffectPools(e)}spawnEffect(e,t){const n=this.effectPools[e];if(!n)return!1;const i=n.cursor;n.cursor=(n.cursor+1)%n.items.length;const s=n.items[i];return s.active=!0,s.life=t.life,s.maxLife=t.life,s.position.copy(t.position),s.velocity.copy(t.velocity||new R),t.quaternion?s.quaternion.copy(t.quaternion):s.quaternion.setFromAxisAngle(new R(0,1,0),t.rotationY||0),s.scale=t.scale??1,s.stretch.set(...t.stretch||[1,1,1]),s.growth=t.growth||0,s.gravity=t.gravity||0,s.fadeScale=t.fadeScale!==!1,n.mesh.setColorAt(i,this.effectColor.setHex(t.color||16777215)),n.mesh.instanceColor&&(n.mesh.instanceColor.needsUpdate=!0),this.effectTotals[e]+=1,!0}updateEffectPools(e){for(const t of Object.values(this.effectPools)){let n=0,i=-1;for(let s=0;s<t.items.length;s+=1){const a=t.items[s];if(!a.active)continue;if(a.life-=e,a.life<=0){a.active=!1,this.hideEffectInstance(t.mesh,s);continue}a.position.addScaledVector(a.velocity,e),a.gravity&&(a.velocity.y-=a.gravity*e),a.scale*=1+a.growth*e;const l=a.fadeScale?ut.clamp(a.life/a.maxLife,.04,1):1;this.effectDummy.position.copy(a.position),this.effectDummy.quaternion.copy(a.quaternion),this.effectDummy.scale.set(a.stretch.x*a.scale*l,a.stretch.y*a.scale*l,a.stretch.z*a.scale*l),this.effectDummy.updateMatrix(),t.mesh.setMatrixAt(s,this.effectDummy.matrix),n+=1,i=s}t.activeCount=n,t.mesh.count=i+1,t.mesh.instanceMatrix.needsUpdate=!0}}hideEffectInstance(e,t){this.effectDummy.position.set(0,-1e3,0),this.effectDummy.rotation.set(0,0,0),this.effectDummy.scale.set(0,0,0),this.effectDummy.updateMatrix(),e.setMatrixAt(t,this.effectDummy.matrix)}recordSurfaceEffect(e,t){const n=Xi(t);this.effectTotals[e][n]=(this.effectTotals[e][n]||0)+1}respawn(e,t){if(!e){const n=this.world.getRespawnPose("landing");e=n.position,t=n.heading}this.poseBeforeStep.known=!1,this.body.setTranslation({x:e.x,y:e.y,z:e.z},!0),this.body.setRotation(jv(t),!0),this.body.setLinvel({x:0,y:0,z:0},!0),this.body.setAngvel({x:0,y:0,z:0},!0),this.controller?.resetTransientState(),this.speed=0,this.airborneTime=0,this.wasAirborne=!1,this.lastAirborneVerticalSpeed=0,this.surfaceDustAccumulator=0,this.handbrakeAudioCooldown=0,this.surfaceAudioCooldown=0,this.lastAudioState={boost:!1,burnout:!1,wheelie:!1,handbrake:!1,surface:ri.id},this.surfaceTrailDustCounter=Wi(),this.lastLandingIntensity=0,this.lastPosition.copy(e),this.syncModel()}get position(){const e=this.body.translation();return new R(e.x,e.y,e.z)}get heading(){const e=this.body.rotation(),t=new pt(e.x,e.y,e.z,e.w),n=new R(0,0,1).applyQuaternion(t);return Math.atan2(n.x,n.z)}}function Yv(r){const e=new Set($u.flatMap(({rootName:i})=>[i,`WheelSpin${i}`])),t=new Set(Object.keys(Ji));r.traverse(i=>{if(i!==r&&e.delete(i.name),!!i.isMesh)for(const s of[i.material].flat())t.delete(s?.name)});const n=[...e,...t];if(n.length)throw new Error(`The car model sabre-turbo.glb is missing ${n.join(", ")}. The model must be exported again from play-assets/source/blender/export_sabre_turbo.py with the names Vehicle.js expects.`)}function Wi(){return Object.fromEntries(Wv.map(r=>[r,0]))}function $v(r){r.updateMatrixWorld(!0);const e=r.matrixWorld.clone().invert(),t=new R;let n=1/0;return r.traverse(i=>{if(!i.isMesh||!i.geometry?.attributes?.position)return;const s=i.geometry.attributes.position;i.updateMatrixWorld(!0);for(let a=0;a<s.count;a+=1)t.set(s.getX(a),s.getY(a),s.getZ(a)).applyMatrix4(i.matrixWorld).applyMatrix4(e),n=Math.min(n,t.y)}),Number.isFinite(n)?n:-.34}function Ir(r){return r?{...ri,...r}:ri}function Kv(r){return r&&(r.audioId||r.id)||"road"}function Xi(r){return r&&(r.effectId||r.audioId||r.id)||"road"}function Hh(r,e,t){const n=r>>16&255,i=r>>8&255,s=r&255,a=e>>16&255,l=e>>8&255,c=e&255,u=(f,o)=>Math.round(f+(o-f)*t);return u(n,a)<<16|u(i,l)<<8|u(s,c)}function jv(r){const e=new pt().setFromEuler(new qt(0,r,0));return{x:e.x,y:e.y,z:e.z,w:e.w}}function Zv(r){if(Wh(r,"WheelSpin")||Wh(r,"WheelFront"))return!0;const e=Array.isArray(r.material)?r.material.map(n=>n?.name||"").join(" "):r.material?.name||"",t=r.name||"";return Qv(t,e)}function Qv(r,e){return/Glass_Attached(?:RearWindow|SideWindow|Windshield)|attached_.*(?:reflective|smoked|windshield).*glass/i.test(`${r} ${e}`)}function Wh(r,e){let t=r;for(;t;){if((t.name||"").startsWith(e))return!0;t=t.parent}return!1}function Jv(r){for(const e of r.children)Xv.has(e.name)||(e.position.y+=hl);r.userData.bodyVisualLift=hl}function ey(r){const e=[];r.traverse(t=>{(t.name||"").startsWith("WheelSpin")&&e.push(t)});for(const t of e)Yu(t,{namePrefix:`${t.name}_batch`,shouldSkip:n=>n.material?.transparent===!0})}function Ku(r,e,t=""){if(Array.isArray(r))return r.map(l=>Ku(l,e,t));if(!r)return r;const n=r.name||"",i=t.includes("Windshield")&&!t.includes("Reflection")&&!t.includes("Wiper"),s=`${n}:${i?"windshield":"standard"}`;if(e.has(s))return e.get(s);let a=r;if(n in Ji)a=new Ke({name:n,color:Ji[n].colour.clone().multiplyScalar(Ji[n].brightness)});else if(n.includes("metallic_paint")||n.includes("cabin_paint")){const l=n.includes("cabin");a=new en({name:n,color:l?10823954:12530964,metalness:l?.62:.72,roughness:l?.33:.27,clearcoat:.78,clearcoatRoughness:.2}),ty(a,l)}else(n.includes("reflective_glass")||n.includes("smoked")||n.includes("glass"))&&(a=i?new en({name:n,color:1583921,metalness:0,roughness:.045,clearcoat:.96,clearcoatRoughness:.04,transparent:!1,opacity:1,depthWrite:!0,side:yt}):new en({name:n,color:2705743,metalness:0,roughness:.06,clearcoat:.82,clearcoatRoughness:.06,transparent:!0,opacity:.78,depthWrite:!1,side:yt}));return e.set(s,a),a}function ty(r,e=!1){r.onBeforeCompile=t=>{t.vertexShader=t.vertexShader.replace("#include <common>",`#include <common>
varying vec3 vSabrePaintPosition;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vSabrePaintPosition = position;`),t.fragmentShader=t.fragmentShader.replace("#include <common>",`#include <common>
varying vec3 vSabrePaintPosition;
float sabreHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float sabreNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = sabreHash(i);
  float b = sabreHash(i + vec2(1.0, 0.0));
  float c = sabreHash(i + vec2(0.0, 1.0));
  float d = sabreHash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}`).replace("#include <color_fragment>",`#include <color_fragment>
float sabreFleck = sabreNoise(vSabrePaintPosition.xz * 21.0 + vSabrePaintPosition.yy * 5.0);
float sabreFine = sabreNoise(vSabrePaintPosition.xy * 58.0 + vSabrePaintPosition.zz * 4.0);
float sabreBrush = sin((vSabrePaintPosition.z + vSabrePaintPosition.y * 0.18) * 42.0) * 0.5 + 0.5;
float sabreShade = ${e?"0.995":"1.02"} + sabreFleck * 0.045 + sabreFine * 0.018 + sabreBrush * 0.012;
diffuseColor.rgb *= sabreShade;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.20, 0.055), ${e?"0.08":"0.14"});
diffuseColor.rgb += vec3(0.055, 0.018, 0.004) * sabreFine;`)},r.customProgramCacheKey=()=>`sabre-object-paint-grain-${e?"dark":"red"}`}const ny=.6,iy=1.5,sy=3.2;class ry{constructor(e,t,n,i=null){this.camera=e,this.vehicle=t,this.input=n,this.physics=i,this.smoothedTarget=new R,this.mode="follow",this.cinematicTarget=null,this.cinematicPosition=null,this.cinematicFov=null,this.baseFov=e.fov,this.occlusionStats={tests:0,hits:0,lastHitDistance:0,lastResolvedDistance:0},this.feelStats={maxFov:e.fov,maxShake:0,maxSpeedPull:0,maxLateralPull:0}}setCinematic(e,t,n=null){this.mode="cinematic",this.cinematicPosition=e.clone(),this.cinematicTarget=t.clone(),this.cinematicFov=Number.isFinite(n)?n:null}clearCinematic(){this.mode="follow",this.cinematicPosition=null,this.cinematicTarget=null,this.cinematicFov=null}update(e){if(this.mode==="cinematic"&&this.cinematicPosition&&this.cinematicTarget){this.camera.position.lerp(this.cinematicPosition,1-Math.pow(.002,e)),this.smoothedTarget.lerp(this.cinematicTarget,1-Math.pow(.004,e)),this.cinematicFov&&(this.camera.fov+=(this.cinematicFov-this.camera.fov)*Math.min(1,e*4.5),this.camera.updateProjectionMatrix()),this.camera.lookAt(this.smoothedTarget);return}const t=this.vehicle.group.position.clone(),n=this.vehicle.group.quaternion.clone(),i=new R(0,0,1).applyQuaternion(n).setY(0).normalize(),s=new R(1,0,0).applyQuaternion(n).setY(0).normalize(),a=this.vehicle.body.linvel(),l=new R(a.x,0,a.z).dot(s),c=ut.clamp(l/12,-1.8,1.8),u=this.vehicle.controller?.driveState||{},f=this.input.pointer.orbitX,o=new pt().setFromAxisAngle(new R(0,1,0),f),h=i.clone().applyQuaternion(o),d=ut.clamp(Math.abs(this.vehicle.speed)/42,0,1),p=ut.clamp(Math.abs(this.vehicle.speed)*.19,0,5.8),_=this.input.pointer.zoom,g=this.input.pointer.orbitY,m=this.camera.aspect<.72,x=m?1.1:4.6,M=m?-27.5:-12.8,S=m?11.2:6.65,E=m?.22:.32,T=t.clone().add(new R(0,1.28+d*.28,0)).addScaledVector(h,x+d*(m?.82:1.25)).addScaledVector(s,c*(u.handbrake?.34:.24)),P=t.clone().addScaledVector(h,(M-p*(m?.72:1))*_).addScaledVector(s,-c*(u.handbrake?1.22:.66)).add(new R(0,S+p*E+(u.wheelie?.55:0)+g*4.5,0)),v=performance.now()*.001,b=v-(this.vehicle.lastLandingAt??-1/0),U=b<.34?(1-b/.34)*(this.vehicle.lastLandingIntensity||0)*.34:0,C=(u.boost?.24:0)+(u.handbrake?.1:0)+(u.burnout?.18:0)+(u.wheelie?.14:0)+U;if(C>0){const k=v;P.add(new R(Math.sin(k*31)*C,Math.sin(k*43)*C*.42,Math.cos(k*29)*C))}const D=1-Math.pow(.001,e),O=1-Math.pow(5e-4,e),B=this.keepAboveGround(T,this.resolveCameraOcclusion(T,P));this.camera.position.lerp(B,D*.62),this.smoothedTarget.lerp(T,O*.7);const G=this.baseFov+(m?8:0)+Math.min(8.2,Math.abs(this.vehicle.speed)*.15)+(u.boost?3.2:0)+(u.handbrake?1.45:0)+(u.wheelie?1.15:0)+U*1.6;this.camera.fov+=(G-this.camera.fov)*Math.min(1,e*4.8),this.feelStats.maxFov=Math.max(this.feelStats.maxFov,this.camera.fov),this.feelStats.maxShake=Math.max(this.feelStats.maxShake,C),this.feelStats.maxSpeedPull=Math.max(this.feelStats.maxSpeedPull,p),this.feelStats.maxLateralPull=Math.max(this.feelStats.maxLateralPull,Math.abs(c)),this.camera.updateProjectionMatrix(),this.camera.lookAt(this.smoothedTarget)}resolveCameraOcclusion(e,t){if(!this.physics?.world||!this.physics?.RAPIER)return t;const n=t.clone().sub(e),i=n.length();if(i<1)return t;const s=n.multiplyScalar(1/i),a=this.physics.castStaticCameraRay?.(e,s,i)||this.castRapierRay(e,s,i);if(this.occlusionStats.tests+=1,!a||!Number.isFinite(a.toi))return t;const l=Math.max(3.2,a.toi-1.05);return this.occlusionStats.hits+=1,this.occlusionStats.lastHitDistance=Number(a.toi.toFixed(2)),this.occlusionStats.lastResolvedDistance=Number(l.toFixed(2)),e.clone().addScaledVector(s,l)}keepAboveGround(e,t){const n=this.vehicle.world?.island;if(!n)return t;const i=t.clone().sub(e),s=i.length();if(s<1)return t;const a=i.multiplyScalar(1/s),l=new R;let c=s;for(let f=1;f<=s;f+=1)if(l.copy(e).addScaledVector(a,f),l.y<n.heightAt(l.x,l.z)+ny){c=Math.max(sy,f-1);break}const u=e.clone().addScaledVector(a,c);return u.y=Math.max(u.y,n.heightAt(u.x,u.z)+iy),u}castRapierRay(e,t,n){const i=new this.physics.RAPIER.Ray({x:e.x,y:e.y,z:e.z},{x:t.x,y:t.y,z:t.z});return this.physics.world.castRay(i,n,!0,void 0,void 0,void 0,this.vehicle?.body||void 0)}}const ay=""+new URL("runtime-props.glb",import.meta.url).href;async function oy(){const r=await new ql().loadAsync(ay),e=new Map;for(const t of r.scene.children)t.name.startsWith("Env")&&e.set(t.name,t);return r.scene.traverse(t=>{if(!t.isMesh)return;const n=Array.isArray(t.material)?t.material:[t.material];for(const i of n)i.side=on}),{clone(t){const n=e.get(t);if(!n)return null;const i=n.clone(!0);return i.visible=!0,i}}}const ly=""+new URL("island.glb",import.meta.url).href,cy={grassDeep:3498810,grassLight:7311166,grassDry:10721874,earth:7035456,sandDry:14268810,sandWet:9401692},ju=`
vec2 terrainUv( vec2 p, float span, float grid ) {
	return ( p / span + 0.5 ) * ( grid - 1.0 ) / grid + 0.5 / grid;
}
`,Zu=`
uniform vec3 u_grassDeep;
uniform vec3 u_grassLight;
uniform vec3 u_grassDry;
float groundHash( vec2 p ) {
	vec3 p3 = fract( vec3( p.xyx ) * 0.1031 );
	p3 += dot( p3, p3.yzx + 33.33 );
	return fract( ( p3.x + p3.y ) * p3.z );
}
float groundNoise( vec2 p ) {
	vec2 i = floor( p );
	vec2 f = fract( p );
	f = f * f * ( 3.0 - 2.0 * f );
	return mix( mix( groundHash( i ), groundHash( i + vec2( 1.0, 0.0 ) ), f.x ), mix( groundHash( i + vec2( 0.0, 1.0 ) ), groundHash( i + vec2( 1.0, 1.0 ) ), f.x ), f.y );
}
// Broad patches of deeper and lighter green, with drier ground showing through here and there.
vec3 groundGrassColour( vec2 p, float richness ) {
	float broad = groundNoise( p * 0.045 );
	float mid = groundNoise( p * 0.31 + 17.0 );
	vec3 grass = mix( u_grassDeep, u_grassLight, smoothstep( 0.3, 0.7, broad * 0.6 + richness * 0.4 ) );
	return mix( grass, u_grassDry, smoothstep( 0.7, 0.95, mid ) * 0.22 );
}
`,Xh={shoulder:-2,surface:-4,marks:-6},hy=1.6,Ot=4;async function uy(){return(await new ql().loadAsync(ly)).scene}class dy{constructor(e,t){this.world=e,this.model=t,this.roads=[]}build(){const e=this.model.getObjectByName("ground");if(!e?.geometry)throw new Error('The island model has no terrain named "ground".');this.readTerrain(e),this.coarsenDeepSeaBed(e),this.dressGround(e),this.roadGroup=new Ft,this.roadGroup.name="roads";const t=[];if(this.model.traverse(n=>{n.isMesh&&n.name.startsWith("road_")&&t.push(n)}),!t.length)throw new Error("The island model has no roads.");for(const n of t)this.dressRoad(n);if(!this.roads.length)throw new Error("No road in the island model carries a centre line.");this.world.scene.add(e,this.roadGroup),this.world.physics.createFixedTrimesh([0,0,0],e.geometry.attributes.position.array,e.geometry.index.array,{debugName:"ground_collider",visualName:"ground",friction:1.08,restitution:.01})}readTerrain(e){const{grid:t,span:n,water_y:i}=e.userData,s=e.geometry.attributes.position,a=e.geometry.attributes.color;if(!t||!n||s.count!==t*t)throw new Error(`The terrain is not the ${t} by ${t} grid its own properties describe (${s.count} points).`);if(!a||a.itemSize!==4)throw new Error("The terrain carries no four-channel data attribute.");if(!Number.isFinite(i))throw new Error("The terrain does not say where sea level is.");this.grid=t,this.span=n,this.waterY=i,this.heights=new Float32Array(t*t),this.sand=new Float32Array(t*t),this.data=new Uint8Array(t*t*4);const l=n/(t-1);for(let c=0;c<s.count;c+=1){const u=Math.round((s.getX(c)+n/2)/l),f=Math.round((s.getZ(c)+n/2)/l);this.heights[f*t+u]=s.getY(c),this.sand[f*t+u]=a.getX(c);const o=(f*t+u)*4;this.data[o]=Math.round(a.getX(c)*255),this.data[o+1]=Math.round(a.getY(c)*255),this.data[o+2]=Math.round(a.getZ(c)*255),this.data[o+3]=Math.round(a.getW(c)*255)}e.geometry.setAttribute("terrain",a),e.geometry.deleteAttribute("color")}coarsenDeepSeaBed(e){const t=e.geometry.attributes.position,n=e.geometry.index.array,i=this.grid,s=this.span/(i-1),a=Math.floor((i-1)/Ot),l=this.waterY-hy,c=d=>Math.round((t.getZ(d)+this.span/2)/s),u=d=>Math.round((t.getX(d)+this.span/2)/s),f=new Uint8Array(a*a).fill(1),o=new Int32Array(i*i).fill(-1);for(let d=0;d<t.count;d+=1)o[c(d)*i+u(d)]=d;for(let d=0;d<i;d+=1)for(let p=0;p<i;p+=1)if(!(this.heights[d*i+p]<l))for(const _ of new Set([Math.floor(d/Ot),Math.floor((d-1)/Ot)]))for(const g of new Set([Math.floor(p/Ot),Math.floor((p-1)/Ot)]))_>=0&&g>=0&&_<a&&g<a&&(f[_*a+g]=0);const h=[];for(let d=0;d<n.length;d+=3){const p=[n[d],n[d+1],n[d+2]],_=Math.floor(p.reduce((M,S)=>M+c(S),0)/3),g=Math.floor(p.reduce((M,S)=>M+u(S),0)/3),m=Math.floor(_/Ot),x=Math.floor(g/Ot);m<a&&x<a&&f[m*a+x]||h.push(...p)}for(let d=0;d<a;d+=1)for(let p=0;p<a;p+=1){if(!f[d*a+p])continue;const _=d*Ot,g=p*Ot,m=o[_*i+g],x=o[(_+Ot)*i+g],M=o[(_+Ot)*i+g+Ot],S=o[_*i+g+Ot];h.push(m,x,M,m,M,S);const E=[[-1,0,T=>[_,g+T]],[1,0,T=>[_+Ot,g+T]],[0,-1,T=>[_+T,g]],[0,1,T=>[_+T,g+Ot]]];for(const[T,P,v]of E){const b=d+T,U=p+P;if(b<0||U<0||b>=a||U>=a||f[b*a+U])continue;const C=[];for(let D=0;D<=Ot;D+=1){const[O,B]=v(D);C.push(o[O*i+B])}for(let D=1;D<Ot;D+=1)h.push(C[0],C[D],C[D+1],C[0],C[D+1],C[D])}}e.geometry.setIndex(h)}dressGround(e){const t=new li({color:16777215});t.name="ground";const n=Object.fromEntries(Object.entries(cy).map(([i,s])=>[`u_${i}`,{value:new le(s)}]));this.groundColourUniforms=n,this.grassCover={u_grassCentre:{value:new Ee},u_grassReach:{value:0}},t.onBeforeCompile=i=>{Object.assign(i.uniforms,n,this.grassCover),i.vertexShader=i.vertexShader.replace("#include <common>",`#include <common>
attribute vec4 terrain;
varying vec4 vTerrain;
varying vec2 vGroundPosition;`).replace("#include <begin_vertex>",`#include <begin_vertex>
vTerrain = terrain;
vGroundPosition = position.xz;`),i.fragmentShader=i.fragmentShader.replace("#include <common>",`#include <common>
varying vec4 vTerrain;
varying vec2 vGroundPosition;
uniform vec3 u_earth;
uniform vec3 u_sandDry;
uniform vec3 u_sandWet;
uniform vec2 u_grassCentre;
uniform float u_grassReach;
${Zu}`).replace("#include <color_fragment>",`#include <color_fragment>
	float groundMid = groundNoise( vGroundPosition * 0.31 + 17.0 );
	float groundFine = groundNoise( vGroundPosition * 2.3 + 5.0 );
	// Under the blades the ground is darker than the grass colour; beyond them it is the grass colour, so the
	// edge of the bladed patch cannot be seen.
	float groundUnderBlades = u_grassReach > 0.0 ? 1.0 - smoothstep( 0.7, 0.98, length( vGroundPosition - u_grassCentre ) / u_grassReach ) : 0.0;
	vec3 groundGrass = groundGrassColour( vGroundPosition, vTerrain.g ) * mix( 1.0, 0.78, groundUnderBlades ) * ( 0.94 + groundFine * 0.12 );
	// Worn earth in a narrow, uneven strip beside the roads.
	float groundWorn = smoothstep( 0.3, 0.85, vTerrain.a * ( 0.6 + groundMid * 0.8 ) );
	groundGrass = mix( groundGrass, u_earth * ( 0.9 + groundFine * 0.2 ), groundWorn * 0.6 );
	// Sand takes over towards the coast along a ragged edge, and darkens where the sea wets it.
	float groundSandAmount = smoothstep( 0.4, 0.6, vTerrain.r + ( groundMid - 0.5 ) * 0.3 );
	vec3 groundSand = mix( u_sandDry, u_sandWet, smoothstep( 0.15, 0.85, vTerrain.b ) ) * ( 0.95 + groundFine * 0.1 );
	diffuseColor.rgb = mix( groundGrass, groundSand, groundSandAmount );`)},t.customProgramCacheKey=()=>"island-ground",e.material=In(t),e.receiveShadow=!0,e.castShadow=!1}dressRoad(e){const t=e.name.split("_").pop();if(!(t in Xh))throw new Error(`The road mesh "${e.name}" is not a shoulder, a surface or marks.`);const n=new li({color:e.material.color.clone(),side:yt});n.name=e.material.name,n.polygonOffset=!0;const i=Xh[t]+(e.userData.paved?0:1);if(n.polygonOffsetFactor=i,n.polygonOffsetUnits=i,e.material=In(n),e.receiveShadow=!0,e.castShadow=!1,this.roadGroup.add(e),t!=="surface")return;const{road_id:s,hierarchy:a,width:l,closed:c,centerline:u}=e.userData;if(!s||!Array.isArray(u)||u.length<4)throw new Error(`The road surface "${e.name}" carries no centre line.`);this.roads.push({id:s,name:s,hierarchy:a,width:l,closed:!!c,points:Float32Array.from(u)})}heightAt(e,t){return this.sample(this.heights,e,t,this.heights[0])}sandAt(e,t){return this.sample(this.sand,e,t,0)}outlineAtDepth(e,t=96){const n=[];for(let i=0;i<t;i+=1){const s=i/t*Math.PI*2,a=Math.cos(s),l=Math.sin(s);let c=this.span/2;for(;c>2&&this.depthAt(a*(c-2),l*(c-2))>=e;)c-=2;let u=c-2;for(let f=0;f<12;f+=1){const o=(u+c)/2;this.depthAt(a*o,l*o)<e?u=o:c=o}n.push([a*u,l*u])}return n}inlandWaterOutline(e=48){const t=this.span/(this.grid-1);let n=0,i=0,s=0;for(let c=0;c<this.grid;c+=1)for(let u=0;u<this.grid;u+=1){const f=u*t-this.span/2,o=c*t-this.span/2;this.depthAt(f,o)>0&&this.sandAt(f,o)<.5&&(n+=f,i+=o,s+=1)}if(!s)return null;const a=[n/s,i/s],l=[];for(let c=0;c<e;c+=1){const u=c/e*Math.PI*2;let f=0;for(;f<80&&this.depthAt(a[0]+Math.cos(u)*(f+.5),a[1]+Math.sin(u)*(f+.5))>0;)f+=.5;l.push([a[0]+Math.cos(u)*f,a[1]+Math.sin(u)*f])}return l}depthAt(e,t){return this.waterY-this.heightAt(e,t)}sample(e,t,n,i){const s=this.span/(this.grid-1),a=(t+this.span/2)/s,l=(n+this.span/2)/s;if(a<0||l<0||a>this.grid-1||l>this.grid-1)return i;const c=Math.min(this.grid-2,Math.floor(a)),u=Math.min(this.grid-2,Math.floor(l)),f=a-c,o=l-u,h=(d,p)=>e[d*this.grid+p];return o>=f?h(u,c)+(h(u+1,c)-h(u,c))*o+(h(u+1,c+1)-h(u+1,c))*f:h(u,c)+(h(u,c+1)-h(u,c))*f+(h(u+1,c+1)-h(u,c+1))*o}roadAt(e,t,n=0){let i=null,s=1/0;for(const a of this.roads){const l=a.width/2+n,c=a.points,u=c.length/2,f=a.closed?u:u-1;for(let o=0;o<f;o+=1){const h=c[o*2],d=c[o*2+1],p=(o+1)%u,_=c[p*2]-h,g=c[p*2+1]-d,m=Math.max(0,Math.min(1,((e-h)*_+(t-d)*g)/(_*_+g*g||1))),x=Math.hypot(e-h-_*m,t-d-g*m);x<=l&&x-a.width/2<s&&(s=x-a.width/2,i=a)}}return i}roadPoseNear(e,t,n,i=40){let s=null;for(const a of this.roads){if(a.hierarchy==="dirt")continue;const l=a.points,c=l.length/2,u=a.closed?c:c-1;for(let f=0;f<u;f+=1){const o=l[f*2],h=l[f*2+1],d=(f+1)%c,p=l[d*2]-o,_=l[d*2+1]-h,g=Math.hypot(p,_)||1,m=Math.max(0,Math.min(1,((e-o)*p+(t-h)*_)/(g*g))),x=o+p*m,M=h+_*m,S=Math.hypot(e-x,t-M);if(S>i||s&&S>=s.distance||this.roads.some(P=>P!==a&&this.distanceToRoad(P,x,M)<P.width/2+a.width))continue;let E=Math.atan2(p,_);Math.cos(E-n)<0&&(E+=Math.PI);const T=a.width/4;s={distance:S,x:x+Math.cos(E)*T,z:M-Math.sin(E)*T,heading:E}}}return s}distanceToRoad(e,t,n){let i=1/0;const s=e.points;for(let a=0;a<s.length;a+=2)i=Math.min(i,Math.hypot(t-s[a],n-s[a+1]));return i}getHeightTexture(){if(this.heightTexture)return this.heightTexture;let e=1/0;for(const i of this.heights)e=Math.min(e,i);const t=new Uint16Array(this.grid*this.grid);for(let i=0;i<t.length;i+=1)t[i]=Rf.toHalfFloat(this.heights[i]);const n=new $s(t,this.grid,this.grid,ea,$t);return n.magFilter=_t,n.minFilter=_t,n.needsUpdate=!0,this.heightTexture={texture:n,low:e,span:this.span,grid:this.grid},this.heightTexture}getDataTexture(){return this.dataTexture?this.dataTexture:(this.dataTexture=new $s(this.data,this.grid,this.grid,Jt,Yt),this.dataTexture.magFilter=_t,this.dataTexture.minFilter=_t,this.dataTexture.needsUpdate=!0,this.dataTexture)}}const Us={low:{clouds:5,water:"low"},medium:{clouds:9,water:"medium"},high:{clouds:12,water:"high"}},no=["low","medium","high"],Lr={low:4,medium:10,high:16},qi={low:0,medium:8,high:12},Dr=5,io={lit:new le(16763304),warm:new le(16752522),shade:new le(8351680)};class fy{constructor(e){this.world=e,this.clouds=[],this.sunDisk=null,this.sunGlows=[],this.horizonRibbons=[],this.skyWisps=[],this.cloudBanks=[],this.cloudBankMesh=null,this.cloudBankLimit=qi.medium,this.skyWispLimit=Lr.medium,this.cloudShadowMesh=null,this.shadowDummy=new je,this.wispDummy=new je}build(){this.createSkyDome(),this.createHorizonRibbons(),this.createClouds(),this.createCloudBanks(),this.createSkyWisps()}createSkyDome(){const e=new rs(sn*3.2,48,24),t=new Rt({side:Wt,uniforms:{zenith:{value:Xe.skyZenith.clone()},upper:{value:Xe.skyUpper.clone()},horizon:{value:Xe.skyHorizon.clone()},low:{value:Xe.skyLow.clone()},sunDirection:{value:Xe.sunDirection.clone()},sunGlow:{value:Xe.sunDisk.clone()}},vertexShader:`
        varying vec3 vWorldPosition;
        void main() {
          vec4 worldPosition = modelMatrix * vec4(position, 1.0);
          vWorldPosition = worldPosition.xyz;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,fragmentShader:`
        varying vec3 vWorldPosition;
        uniform vec3 zenith;
        uniform vec3 upper;
        uniform vec3 horizon;
        uniform vec3 low;
        uniform vec3 sunDirection;
        uniform vec3 sunGlow;
        void main() {
          vec3 direction = normalize(vWorldPosition);
          // Height above the horizon, 0 at the horizon and 1 straight up. Below the horizon stays the low colour.
          float h = max(direction.y, 0.0);
          vec3 color = mix(low, horizon, smoothstep(0.0, 0.07, h));
          color = mix(color, upper, smoothstep(0.05, 0.32, h));
          color = mix(color, zenith, smoothstep(0.26, 0.85, h));
          // The sky is warmer and brighter on the side the sun is setting.
          float towardSun = max(dot(direction, sunDirection), 0.0);
          color += sunGlow * (pow(towardSun, 5.0) * 0.32 + pow(towardSun, 48.0) * 0.5);
          gl_FragColor = vec4(color, 1.0);
        }
      `}),n=new lt(e,t);n.name="MedievalIslandSkyDome",this.world.scene.add(n);const i=new Ke({color:Xe.sunDisk,transparent:!0,opacity:.78,depthWrite:!1});this.sunDisk=new lt(new js(8.5,48),i),this.sunDisk.name="CinematicSunDisk",this.sunDisk.position.set(-184,34,-158),this.sunDisk.lookAt(0,15,0),this.world.scene.add(this.sunDisk);const s=[{radius:16,color:16760963,opacity:.13},{radius:28,color:16748391,opacity:.07},{radius:44,color:10217471,opacity:.032}];for(let a=0;a<s.length;a+=1){const l=s[a],c=new lt(new js(l.radius,48),new Ke({color:l.color,transparent:!0,opacity:l.opacity,depthWrite:!1,side:yt}));c.name=`CinematicSunGlow_${a}`,c.position.copy(this.sunDisk.position),c.position.multiplyScalar(.998-a*.002),c.lookAt(0,15,0),this.world.scene.add(c),this.sunGlows.push(c)}}createHorizonRibbons(){const e=[{radius:sn*1.22,height:8.5,y:1.8,color:16765850,opacity:.058},{radius:sn*1.36,height:13.5,y:3.3,color:10217471,opacity:.042},{radius:sn*1.55,height:19,y:5.7,color:16777215,opacity:.026}];for(let t=0;t<e.length;t+=1){const n=e[t],i=new lt(new ds(n.radius,n.radius,n.height,160,1,!0),new Ke({color:n.color,transparent:!0,opacity:n.opacity,depthWrite:!1,side:yt}));i.name=`Atmosphere_Horizon_Ribbon_${t}`,i.position.y=n.y,i.userData.baseOpacity=n.opacity,this.world.scene.add(i),this.horizonRibbons.push(i)}}createClouds(){const e=Us.high.clouds;for(let t=0;t<e;t+=1){const n=new Ft;n.name=`Cloud_${t}`;const i=new Ke({vertexColors:!0,transparent:!1,depthWrite:!1,depthTest:!0}),s=8+t%4,a=[];for(let o=0;o<s;o+=1){const h=(t+1)*19.7+o*7.13,d=2.9+ot(h)*1.25,p=new Zr(d,1),_=new le(o%5===0?io.warm:io.lit),g=[],m=p.attributes.position;for(let E=0;E<m.count;E+=1){const T=ut.clamp((-m.getY(E)/d+.25)*.46,0,.48),P=_.clone().lerp(io.shade,T);g.push(P.r,P.g,P.b)}p.setAttribute("color",new st(g,3));const x=o-(s-1)*.5,M=o%3,S=new De().compose(new R(x*1.28+(ot(h+2.1)-.5)*.74,Math.sin(o*1.23+t)*.92+M*.54,Math.cos(o*1.91+t*.3)*2.05+(M-1)*.92),new pt().setFromEuler(new qt((ot(h+3.7)-.5)*.18,(ot(h+5.2)-.5)*.38,(ot(h+8.4)-.5)*.16)),new R(1.75+ot(h+11.1)*.6,.9+ot(h+13.9)*.28,1.18+ot(h+17.6)*.52));p.applyMatrix4(S),a.push(p)}const l=ra(a,!1),c=new lt(l,i);c.name=`Cloud_${t}_merged_lobes`,n.add(c);const u=t/e*Math.PI*2,f=142+t%5*24;n.position.set(Math.cos(u)*f,58+t%4*5.4,Math.sin(u)*f),n.rotation.set((t%3-1)*.018,u+(ot(t*4.9)-.5)*.24,(ot(t*7.1)-.5)*.035),n.scale.setScalar(.86+t%5*.11),this.world.scene.add(n),this.clouds.push(n)}this.applyQuality()}createCloudBanks(){const e=qi.high*Dr,t=new Zr(1,1),n=new Ke({color:16318463,transparent:!0,opacity:.34,depthWrite:!1,side:yt});this.cloudBankMesh=new _n(t,n,e),this.cloudBankMesh.name="Atmosphere_Horizon_Cloud_Banks",this.cloudBankMesh.frustumCulled=!1,this.cloudBankMesh.instanceMatrix.setUsage(_u),this.world.scene.add(this.cloudBankMesh);for(let i=0;i<qi.high;i+=1){const s=-Math.PI*.18+i/qi.high*Math.PI*2+(ot(i*4.11)-.5)*.18;this.cloudBanks.push({angle:s,radius:sn*(1.02+ot(i*7.23)*.32),y:14+ot(i*9.41)*12,width:22+ot(i*11.17)*24,height:2.2+ot(i*13.61)*3.1,phase:i*.83,speed:.055+ot(i*17.29)*.055,drift:3.8+ot(i*19.73)*5.5})}this.writeCloudBanks(0)}writeCloudBanks(e){if(!this.cloudBankMesh)return;const t=Math.min(this.cloudBankLimit,this.cloudBanks.length);let n=0;for(let i=0;i<t;i+=1){const s=this.cloudBanks[i],a=Math.sin(e*s.speed+s.phase),l=s.angle+a*.01,c=Math.cos(l)*(s.radius+a*s.drift),u=Math.sin(l)*(s.radius+a*s.drift),f=-l-Math.PI*.5;for(let o=0;o<Dr;o+=1){const h=o-(Dr-1)*.5,d=s.phase+o*.67,p=h*s.width*.32,_=Math.sin(e*s.speed*1.3+d)*.42+o%2*.65;this.wispDummy.position.set(c+Math.cos(l+Math.PI*.5)*p,s.y+_,u+Math.sin(l+Math.PI*.5)*p),this.wispDummy.rotation.set(0,f,Math.sin(d)*.04),this.wispDummy.scale.set(s.width*(.24+o%3*.05),s.height*(.72+ot((i+1)*(o+3.7))*.42),s.width*(.09+o%2*.035)),this.wispDummy.updateMatrix(),this.cloudBankMesh.setMatrixAt(n++,this.wispDummy.matrix)}}for(;n<this.cloudBankMesh.instanceMatrix.count;n+=1)this.wispDummy.position.set(0,-1e3,0),this.wispDummy.scale.set(0,0,0),this.wispDummy.updateMatrix(),this.cloudBankMesh.setMatrixAt(n,this.wispDummy.matrix);this.cloudBankMesh.count=t*Dr,this.cloudBankMesh.instanceMatrix.needsUpdate=!0}createSkyWisps(){const e=Lr.high,t=new Yn(1,1),n=new Ke({color:15925247,transparent:!0,opacity:.12,depthWrite:!1,side:yt});this.skyWispMesh=new _n(t,n,e),this.skyWispMesh.name="Atmosphere_Horizon_Wisps",this.skyWispMesh.frustumCulled=!1,this.world.scene.add(this.skyWispMesh);for(let i=0;i<e;i+=1){const s=[.88,1.18,1.53,1.86],a=i<s.length?s[i]+(ot(i*2.31)-.5)*.08:-Math.PI*.12+i/e*Math.PI*2+(ot(i*2.31)-.5)*.18,l=sn*(1.1+ot(i*3.67)*.55),c=i<s.length;this.skyWisps.push({angle:a,radius:l,y:c?21+i*3.2:18+ot(i*5.19)*15,width:c?38+ot(i*7.71)*22:18+ot(i*7.71)*32,height:c?1.15+ot(i*11.43)*1.05:.85+ot(i*11.43)*1.65,phase:i*.71,speed:.08+ot(i*13.91)*.08,drift:1.2+ot(i*17.17)*2.8})}this.writeSkyWisps(0)}writeSkyWisps(e){if(!this.skyWispMesh)return;const t=Math.min(this.skyWispLimit,this.skyWisps.length);for(let n=0;n<t;n+=1){const i=this.skyWisps[n],s=Math.sin(e*i.speed+i.phase),a=i.angle+s*.006;this.wispDummy.position.set(Math.cos(a)*(i.radius+s*i.drift),i.y+Math.cos(e*i.speed*.7+i.phase)*.22,Math.sin(a)*(i.radius+s*i.drift)),this.wispDummy.rotation.set(0,a+Math.PI*.5,0),this.wispDummy.scale.set(i.width*(.92+s*.035),i.height,1),this.wispDummy.updateMatrix(),this.skyWispMesh.setMatrixAt(n,this.wispDummy.matrix)}for(let n=t;n<this.skyWisps.length;n+=1)this.wispDummy.position.set(0,-1e3,0),this.wispDummy.scale.set(0,0,0),this.wispDummy.updateMatrix(),this.skyWispMesh.setMatrixAt(n,this.wispDummy.matrix);this.skyWispMesh.count=t,this.skyWispMesh.instanceMatrix.needsUpdate=!0}applyQuality(){const e=this.world.getQualityProfile();for(let n=0;n<this.clouds.length;n+=1)this.clouds[n].visible=n<e.clouds;for(let n=0;n<this.sunGlows.length;n+=1)this.sunGlows[n].visible=this.world.landscapeQuality==="low"?n===0:!0;for(let n=0;n<this.horizonRibbons.length;n+=1)this.horizonRibbons[n].visible=this.world.landscapeQuality==="low"?n===0:!0;this.cloudShadowMesh&&(this.cloudShadowMesh.count=e.clouds,this.cloudShadowMesh.visible=this.world.landscapeQuality!=="low"&&e.clouds>0),this.skyWispLimit=Lr[this.world.landscapeQuality]||Lr.medium,this.skyWispMesh&&(this.skyWispMesh.count=this.skyWispLimit,this.skyWispMesh.visible=this.skyWispLimit>0,this.skyWispMesh.instanceMatrix.needsUpdate=!0);const t=qi[this.world.landscapeQuality];this.cloudBankLimit=t===void 0?qi.medium:t,this.cloudBankMesh&&(this.cloudBankMesh.visible=this.cloudBankLimit>0,this.writeCloudBanks(0))}update(e,t){this.sunDisk&&(this.sunDisk.material.opacity=.68+Math.sin(t*.18)*.06);for(let n=0;n<this.sunGlows.length;n+=1){const i=this.sunGlows[n];i.material.opacity=(n===0?.13:n===1?.07:.032)+Math.sin(t*.16+n)*.01,i.rotation.z+=e*(.018+n*.006)}for(let n=0;n<this.horizonRibbons.length;n+=1){const i=this.horizonRibbons[n];i.material.opacity=i.userData.baseOpacity+Math.sin(t*.18+n*.7)*.007,i.rotation.y+=e*(.0015+n*8e-4)}for(let n=0;n<this.clouds.length;n+=1){const i=this.clouds[n];i.rotation.y+=e*(.01+n*35e-5),i.position.x+=Math.sin(t*.035+n)*e*.1,i.position.z+=Math.cos(t*.025+n*.7)*e*.06}this.writeCloudBanks(t),this.writeSkyWisps(t),this.skyWispMesh&&(this.skyWispMesh.material.opacity=.12+Math.sin(t*.12)*.02)}}function ot(r){const e=Math.sin(r*999.91)*43758.5453;return e%1+(e<0?1:0)}const qh=6,py=.6,my=24,Yh=[.5,.36,.38],gy=.3,$h=[512,256],_y="#c9b383",xy="#3a2815";class vy{constructor(e){this.world=e,this.potatoes=[],this.nextPotato=0,this.visitCount=0,this.sharedCount=null,this.written=null}build(){const e=this.world.stops.markOf("potato","counter");this.spout=this.world.stops.markOf("potato","spout"),this.group=new Ft,this.group.name="potato_farm",this.canvas=document.createElement("canvas"),[this.canvas.width,this.canvas.height]=$h,this.texture=new Fl(this.canvas),this.texture.colorSpace=Et,this.texture.anisotropy=8;const t=new lt(new Yn(e.width,e.height),new Ke({name:"potato_counter",map:this.texture}));t.name="potato_counter",t.position.copy(e.position),t.rotation.y=e.turn,this.group.add(t);const n=ra([new Cn(...Yh),new Cn(.22,.26,.3).translate(.3,-.03,.02),new Cn(.3,.1,.26).translate(-.05,.2,0)]),i=In(new li({name:"summoned_potato",color:11105340}));for(let s=0;s<my;s+=1){const a=new lt(n,i);a.name="summoned_potato",a.castShadow=!0,a.visible=!1,this.group.add(a);const l=this.world.physics.createLooseBox(Yh,a,{weight:gy,friction:.7,restitution:.45});this.potatoes.push({mesh:a,body:l,out:!1,age:0})}this.world.scene.add(this.group),this.write()}get count(){return Number.isFinite(this.sharedCount)?this.sharedCount:this.visitCount}showShared(e){Number.isFinite(e)&&(Number.isFinite(this.sharedCount)&&e<this.sharedCount||(this.sharedCount=e,this.write()))}pop(){this.visitCount+=1,Number.isFinite(this.sharedCount)&&(this.sharedCount+=1),this.spawn(),this.write()}spawn(){const e=this.potatoes[this.nextPotato];this.nextPotato=(this.nextPotato+1)%this.potatoes.length;const{body:t,mesh:n}=e,{x:i,y:s,z:a}=this.spout.position;t.setEnabled(!0),t.setTranslation({x:i,y:s,z:a},!0),t.setRotation({x:0,y:0,z:0,w:1},!0);const l=Math.random()*Math.PI*2,c=1.6+Math.random()*2.2;t.setLinvel({x:Math.sin(l)*c,y:7+Math.random()*2.5,z:Math.cos(l)*c},!0),t.setAngvel({x:(Math.random()-.5)*12,y:(Math.random()-.5)*12,z:(Math.random()-.5)*12},!0),n.position.set(i,s,a),n.scale.setScalar(1),n.visible=!0,e.out=!0,e.age=0}putAway(e){e.body.setEnabled(!1),e.mesh.visible=!1,e.out=!1}update(e){for(const t of this.potatoes)t.out&&(t.age+=e,t.age>=qh?this.putAway(t):t.mesh.scale.setScalar(Math.min(1,(qh-t.age)/py)))}write(){const e=Number.isFinite(this.sharedCount),t=["POTATOES GROWN",this.count.toLocaleString("en-US"),e?"by everyone who stopped here":"on this visit"],[n,i]=$h,s=this.canvas.getContext("2d"),a=getComputedStyle(document.body).fontFamily||"sans-serif";s.fillStyle=_y,s.fillRect(0,0,n,i),s.fillStyle=xy,s.textAlign="center",s.textBaseline="middle",s.font=`800 34px ${a}`,s.fillText(t[0],n/2,44,n-40),s.font=`900 118px ${a}`,s.fillText(t[1],n/2,134,n-40),s.font=`600 26px ${a}`,s.fillText(t[2],n/2,220,n-40),this.texture.needsUpdate=!0,this.written={count:this.count,shared:e,lines:t}}}class yy{constructor(e){this.world=e,this.circuitDummy=new je,this.circuitMarkerColor=new le}build(){const e=wn.length-1,t=new Bl(.82,1.05,24),n=new Ke({color:16777215,transparent:!0,opacity:.62,side:yt,depthWrite:!1});this.circuitRingMesh=new _n(t,n,e),this.circuitRingMesh.name="CIRCUIT_Target_Rings",this.circuitRingMesh.renderOrder=37,this.circuitRingMesh.frustumCulled=!1,this.world.scene.add(this.circuitRingMesh);const i=My(),s=new Ke({color:16777215,transparent:!0,opacity:.5,depthWrite:!1,side:yt});this.circuitArrowMesh=new _n(i,s,e),this.circuitArrowMesh.name="CIRCUIT_Target_Arrows",this.circuitArrowMesh.renderOrder=38,this.circuitArrowMesh.frustumCulled=!1,this.world.scene.add(this.circuitArrowMesh);const a=new Ke({color:16777215,transparent:!0,opacity:.38,depthWrite:!1});this.circuitBeaconMesh=new _n(new ds(.28,.28,1,18,1,!0),a,e),this.circuitBeaconMesh.name="CIRCUIT_Target_Beacons",this.circuitBeaconMesh.renderOrder=36,this.circuitBeaconMesh.frustumCulled=!1,this.world.scene.add(this.circuitBeaconMesh),this.update(0)}update(e=0){const t=!!this.world.circuit?.active;if(this.circuitRingMesh.visible=t,this.circuitArrowMesh.visible=t,this.circuitBeaconMesh.visible=t,!t)return;const n=this.world.circuit||{},i=n.active?n.checkpoint+1:0,s=wn.length-1;for(let a=0;a<s;a+=1){const l=a+1,[c,,u]=wn[l],f=Sy(l),o=n.active&&l===i,h=n.active&&l<=n.checkpoint,d=n.lastCheckpointIndex===l&&n.checkpointPulse||0,p=Math.sin(e*4.6+a*.5)*.5+.5,_=o?3.25+p*.18:h?.72+d*.72:.58+d*.66,g=o?1.12+p*.08:h?.42+d*.56:.34+d*.48,m=o?16773280:h||d>.01?7995333:16751469;this.circuitDummy.position.set(c,o?3.65+p*.12:2.42+d*.18,u),this.circuitDummy.rotation.set(0,f,0),this.circuitDummy.scale.setScalar(_),this.circuitDummy.updateMatrix(),this.circuitRingMesh.setMatrixAt(a,this.circuitDummy.matrix),this.circuitRingMesh.setColorAt(a,this.circuitMarkerColor.setHex(m));const x=o?5.8+p*.36:h?1.8+d*1.2:1.25+d*1.05,M=o?.46+p*.05:h?.42+d*.28:.34+d*.24;this.circuitDummy.position.set(c,.32+x/2,u),this.circuitDummy.rotation.set(0,0,0),this.circuitDummy.scale.set(M,x,M),this.circuitDummy.updateMatrix(),this.circuitBeaconMesh.setMatrixAt(a,this.circuitDummy.matrix),this.circuitBeaconMesh.setColorAt(a,this.circuitMarkerColor.setHex(m));const S=o?3.45+p*.32:3.1+d*.45;this.circuitDummy.position.set(c+Math.sin(f)*S,.5+(o?p*.12:0)+d*.24,u+Math.cos(f)*S),this.circuitDummy.rotation.set(-Math.PI/2,0,f),this.circuitDummy.scale.setScalar(g),this.circuitDummy.updateMatrix(),this.circuitArrowMesh.setMatrixAt(a,this.circuitDummy.matrix),this.circuitArrowMesh.setColorAt(a,this.circuitMarkerColor.setHex(m))}this.circuitRingMesh.instanceMatrix.needsUpdate=!0,this.circuitArrowMesh.instanceMatrix.needsUpdate=!0,this.circuitBeaconMesh.instanceMatrix.needsUpdate=!0,this.circuitRingMesh.instanceColor&&(this.circuitRingMesh.instanceColor.needsUpdate=!0),this.circuitArrowMesh.instanceColor&&(this.circuitArrowMesh.instanceColor.needsUpdate=!0),this.circuitBeaconMesh.instanceColor&&(this.circuitBeaconMesh.instanceColor.needsUpdate=!0)}}function My(){const r=new Float32Array([0,0,2.1,-1.2,0,-.8,-.34,0,-.34,.34,0,-.34,1.2,0,-.8]),e=new xt;return e.setAttribute("position",new mt(r,3)),e.setAttribute("color",new mt(new Float32Array([1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]),3)),e.setIndex([0,1,2,0,2,3,0,3,4]),e.computeVertexNormals(),e}function Sy(r){const e=wn[r],t=wn[Math.min(wn.length-1,r+1)],n=wn[Math.max(0,r-1)],i=r<wn.length-1?e:n,s=r<wn.length-1?t:e;return Math.atan2(s[0]-i[0],s[2]-i[2])}const Kh={low:0,medium:300,high:380},Is=76,by=.11,wy=.42;class Ty{constructor(e){this.world=e,this.mesh=null,this.uniforms={grassCentre:{value:new Ee},grassTime:{value:0},grassPatch:{value:Is},grassBlade:{value:new Ee(by,wy)}}}build(){this.applyQuality()}applyQuality(){this.mesh&&(this.world.scene.remove(this.mesh),this.mesh.geometry.dispose(),this.mesh=null);const e=Kh[this.world.landscapeQuality]??Kh.medium;this.world.island.grassCover.u_grassReach.value=e?Is/2:0,e&&(this.mesh=new lt(this.createGeometry(e),this.createMaterial()),this.mesh.name="grass",this.mesh.frustumCulled=!1,this.mesh.receiveShadow=!0,this.mesh.castShadow=!1,this.world.scene.add(this.mesh))}createGeometry(e){const t=e*e,n=new Float32Array(t*9),i=new Float32Array(t*3),s=new Float32Array(t*3),a=Is/e;let l=12345;const c=()=>(l=(l*1664525+1013904223)%4294967296,l/4294967296);for(let f=0;f<e;f+=1)for(let o=0;o<e;o+=1){const h=f*e+o,d=(f+c())*a-Is/2,p=(o+c())*a-Is/2,_=c();for(let g=0;g<3;g+=1)n[h*9+g*3]=d,n[h*9+g*3+1]=0,n[h*9+g*3+2]=p,i[h*3+g]=g,s[h*3+g]=_}const u=new xt;return u.setAttribute("position",new mt(n,3)),u.setAttribute("corner",new mt(i,1)),u.setAttribute("variety",new mt(s,1)),u}createMaterial(){const e=this.world.island,t=e.getDataTexture(),n=e.getHeightTexture(),i=new li({color:16777215,side:yt});return i.name="grass",i.onBeforeCompile=s=>{Object.assign(s.uniforms,this.uniforms,e.groundColourUniforms,{grassTerrain:{value:t},grassHeights:{value:n.texture},grassSpan:{value:e.span},grassGrid:{value:n.grid},grassSeaLevel:{value:e.waterY}}),s.vertexShader=s.vertexShader.replace("#include <common>",`#include <common>
attribute float corner;
attribute float variety;
uniform vec2 grassCentre;
uniform float grassTime;
uniform float grassPatch;
uniform vec2 grassBlade;
uniform sampler2D grassTerrain;
uniform sampler2D grassHeights;
uniform float grassSpan;
uniform float grassGrid;
uniform float grassSeaLevel;
varying vec2 vGrassFoot;
varying float vGrassTip;
varying float vGrassRichness;
${ju}`).replace("#include <beginnormal_vertex>","vec3 objectNormal = vec3( 0.0, 1.0, 0.0 );").replace("#include <begin_vertex>",`
	// Where this blade stands: its place in the patch, wrapped around the car.
	vec2 grassFoot = mod( position.xz - grassCentre + grassPatch * 0.5, grassPatch ) - grassPatch * 0.5 + grassCentre;
	vec2 grassUv = terrainUv( grassFoot, grassSpan, grassGrid );
	vec4 grassData = texture2D( grassTerrain, grassUv );
	float grassGround = texture2D( grassHeights, grassUv ).r;
	// No blades on sand, on or beside a road, or at the water. Blades shrink away towards the edge of the patch,
	// so the patch has no visible border.
	float grassHere = ( 1.0 - smoothstep( 0.3, 0.5, grassData.r ) ) * ( 1.0 - smoothstep( 0.42, 0.6, grassData.a ) )
		* smoothstep( grassSeaLevel + 0.25, grassSeaLevel + 0.6, grassGround );
	float grassFromCentre = length( grassFoot - grassCentre ) / ( grassPatch * 0.5 );
	grassHere *= 1.0 - smoothstep( 0.7, 0.98, grassFromCentre );
	float grassTall = grassBlade.y * ( 0.55 + variety * 0.9 ) * ( 0.75 + grassData.g * 0.5 ) * grassHere;
	float grassTipness = step( 1.5, corner );
	float grassSide = ( corner - 0.5 ) * 2.0 * ( 1.0 - grassTipness );
	vec2 grassToEye = normalize( cameraPosition.xz - grassFoot );
	vec2 grassAcross = vec2( -grassToEye.y, grassToEye.x );
	vec2 grassWind = vec2( sin( grassTime * 1.3 + grassFoot.x * 0.22 + grassFoot.y * 0.13 ), cos( grassTime * 1.1 + grassFoot.y * 0.19 ) ) * 0.11 * grassTipness * grassTall / grassBlade.y;
	vec3 transformed = vec3( grassFoot.x, grassGround, grassFoot.y );
	transformed.xz += grassAcross * grassSide * grassBlade.x * step( 0.01, grassHere ) + grassWind;
	transformed.y += grassTipness * grassTall;
	vGrassFoot = grassFoot;
	vGrassTip = grassTipness;
	vGrassRichness = grassData.g;`),s.fragmentShader=s.fragmentShader.replace("#include <common>",`#include <common>
varying vec2 vGrassFoot;
varying float vGrassTip;
varying float vGrassRichness;
${Zu}`).replace("#include <color_fragment>",`#include <color_fragment>
	diffuseColor.rgb = groundGrassColour( vGrassFoot, vGrassRichness ) * mix( 0.74, 1.26, vGrassTip );`).replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
	normal = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );`)},i.customProgramCacheKey=()=>"island-grass",In(i)}update(e,t){this.uniforms.grassTime.value=e,this.uniforms.grassCentre.value.set(t.x,t.z),this.world.island.grassCover.u_grassCentre.value.set(t.x,t.z)}}const Ey=5.5,jh=7.5,Ay={height:4.15,radius:.11,weight:1},Ry={center:[0,4.02,.9],halfSize:[.25,.1,.9],weight:.35},Cy=8,Py=3.6,Iy=.15,Zh=1.5,Ly=new le(2762272);class Dy{constructor(e){this.world=e,this.lamps=[],this.dummy=new je}build(){const e=this.world.islandModel,t=e.getObjectByName("lamp"),n=e.getObjectByName("lamp_places")?.userData?.places;if(!t)throw new Error('The island model has no object named "lamp".');if(!Array.isArray(n)||n.length<3)throw new Error("The island model says nowhere to stand its lamps.");const i=n.length/3,s=[];if(t.updateMatrixWorld(!0),t.traverse(u=>{u.isMesh&&s.push(u)}),!s.some(u=>u.material.name==="lamp_glass"))throw new Error('The lamp model has no part made of the material "lamp_glass", so nothing would glow.');this.group=new Ft,this.group.name="lamps";const a=new je;this.meshes=s.map(u=>{const f=u.material.name==="lamp_glass",o=f?new Ke({color:16777215}):In(new li({color:u.material.color.clone()}));o.name=u.material.name;const h=u.geometry.clone().applyMatrix4(new De().copy(t.matrixWorld).invert().multiply(u.matrixWorld)),d=new _n(h,o,i);return d.name=`lamp_${f?"lanterns":"posts"}`,d.castShadow=!f,f&&(this.lanterns=d),this.group.add(d),d});const l=this.meshes;this.litGlass=Xe.lamp.clone().multiplyScalar(Ey);const c=new _n(new Yn(jh*2,jh*2).rotateX(-Math.PI/2),new Ke({color:Xe.lamp.clone().multiplyScalar(.55),alphaMap:Ny(),transparent:!0,blending:Gs,depthWrite:!1,polygonOffset:!0,polygonOffsetFactor:-10,polygonOffsetUnits:-10}),i);c.name="lamp_pools",c.renderOrder=4,this.pools=c,this.group.add(c);for(let u=0;u<i;u+=1){const f=n[u*3],o=n[u*3+1],h=n[u*3+2],d=this.world.island.heightAt(f,o);a.position.set(f,d,o),a.rotation.set(0,h,0),a.updateMatrix();for(const _ of l)_.setMatrixAt(u,a.matrix);this.lanterns.setColorAt(u,this.litGlass),a.position.set(f+Math.sin(h)*1.5,d+.02,o+Math.cos(h)*1.5),a.rotation.set(0,0,0),a.updateMatrix(),c.setMatrixAt(u,a.matrix);const p=this.world.physics.createBreakawayPost([f,d,o],h,Ay,Ry,{debugName:`lamp_post_${u}`,visualName:"lamp_posts"});this.lamps.push({body:p,x:f,z:o,foot:{x:f,y:d,z:o},turn:p.rotation(),standing:!0,loose:!1})}this.lanterns.instanceColor.needsUpdate=!0;for(const u of[...l,c])u.instanceMatrix.needsUpdate=!0,u.computeBoundingSphere(),u.frustumCulled=!1;this.world.scene.add(this.group)}wasHit(e){const t=e.linvel(),n=e.angvel();return Math.hypot(t.x,t.y,t.z)>Zh||Math.hypot(n.x,n.y,n.z)>Zh}update(e){const t=e?.body?e.body.translation():null,n=t?e.body.linvel():null,i=t?Math.hypot(n.x,n.z):0,s=Py+i*Iy;let a=!1;if(this.lamps.forEach((l,c)=>{if(l.standing){if(!l.loose||!this.wasHit(l.body)){const o=!!t&&i>Cy&&Math.hypot(t.x-l.x,t.z-l.z)<s;if(o===l.loose)return;o||(l.body.setTranslation(l.foot,!1),l.body.setRotation(l.turn,!1)),this.world.physics.setPostLoose(l.body,o),l.loose=o;return}l.standing=!1,this.lanterns.setColorAt(c,Ly),this.lanterns.instanceColor.needsUpdate=!0,this.dummy.scale.setScalar(0),this.dummy.updateMatrix(),this.pools.setMatrixAt(c,this.dummy.matrix),this.pools.instanceMatrix.needsUpdate=!0}if(l.body.isSleeping())return;const u=l.body.translation(),f=l.body.rotation();this.dummy.position.set(u.x,u.y,u.z),this.dummy.quaternion.set(f.x,f.y,f.z,f.w),this.dummy.scale.setScalar(1),this.dummy.updateMatrix();for(const o of this.meshes)o.setMatrixAt(c,this.dummy.matrix);a=!0}),a)for(const l of this.meshes)l.instanceMatrix.needsUpdate=!0}}function Ny(){const r=document.createElement("canvas");r.width=128,r.height=128;const e=r.getContext("2d"),t=e.createRadialGradient(64,64,0,64,64,64);return t.addColorStop(0,"rgb(255, 255, 255)"),t.addColorStop(.25,"rgb(150, 150, 150)"),t.addColorStop(.6,"rgb(45, 45, 45)"),t.addColorStop(1,"rgb(0, 0, 0)"),e.fillStyle=t,e.fillRect(0,0,128,128),new Fl(r)}const Fy=4.5,Uy=9;function Oy(r){const e=r.onBeforeCompile,t=r.customProgramCacheKey.bind(r)();return r.onBeforeCompile=(n,i)=>{e.call(r,n,i);const s=n.fragmentShader.replace("#include <clipping_planes_fragment>",`#include <clipping_planes_fragment>
	float sceneryShown = smoothstep( ${Fy.toFixed(1)}, ${Uy.toFixed(1)}, length( vViewPosition ) );
	if ( sceneryShown < fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) + 0.001 ) discard;`);if(s===n.fragmentShader)throw new Error("The scenery material could not be made to thin out near the camera.");n.fragmentShader=s},r.customProgramCacheKey=()=>`${t}|thin-near-camera`,r}class By{constructor(e){this.world=e}build(){const e=new Ft;e.name="scenery";const t=this.world.islandModel.children.filter(n=>n.isMesh&&/^scenery_\d+$/.test(n.name));if(!t.length)throw new Error('The island model holds no scenery: no object named "scenery_<number>".');for(const n of t){if(!n.geometry.attributes.color)throw new Error(`The scenery "${n.name}" has no colours written on its points.`);const i=this.world.islandModel.getObjectByName(`${n.name}_solids`),s=i?.userData?.boxes??[];if(!i||s.length%7!==0)throw new Error(`The scenery "${n.name}" ${i?`lists its solid boxes as ${s.length} numbers; it takes seven a box`:"has no list of solid boxes"}.`);n.material=Oy(In(new li({name:"scenery",vertexColors:!0}))),n.castShadow=!0,n.receiveShadow=!0,e.add(n);for(let a=0;a<s.length;a+=7){const[l,c,u,f,o,h,d]=s.slice(a,a+7);this.world.physics.createFixedBox([l,c,u],[f,o,h],{debugName:`${n.name}_solid_${a/7}`,visualName:n.name,rotation:[0,d,0],friction:.7,restitution:.05})}}this.world.scene.add(e)}}const Qh=2200,ky=.12,zy=1.1,Gy=.9;class Vy{constructor(e){this.world=e,this.secondsUnder=0}build(){const e=this.world.island,t=e.getHeightTexture();this.material=new Rt({transparent:!0,depthWrite:!1,uniforms:{time:{value:0},heights:{value:t.texture},heightFloor:{value:t.low},terrainData:{value:e.getDataTexture()},terrainSpan:{value:t.span},terrainGrid:{value:t.grid},seaLevel:{value:e.waterY},deep:{value:Xe.seaDeep.clone()},shallow:{value:Xe.seaShallow.clone()},farColour:{value:Xe.seaHorizon.clone()},glint:{value:Xe.seaGlint.clone()},foam:{value:Xe.seaFoam.clone()},sunDirection:{value:Xe.sunDirection.clone()},fogNear:{value:Xe.fogNear},fogFar:{value:Xe.fogFar}},vertexShader:`
        varying vec3 vWorld;
        void main() {
          vec4 world = modelMatrix * vec4(position, 1.0);
          vWorld = world.xyz;
          gl_Position = projectionMatrix * viewMatrix * world;
        }
      `,fragmentShader:`
        varying vec3 vWorld;
        uniform float time;
        uniform sampler2D heights;
        uniform float heightFloor;
        uniform sampler2D terrainData;
        uniform float terrainSpan;
        uniform float terrainGrid;
        uniform float seaLevel;
        uniform vec3 deep;
        uniform vec3 shallow;
        uniform vec3 farColour;
        uniform vec3 glint;
        uniform vec3 foam;
        uniform vec3 sunDirection;
        uniform float fogNear;
        uniform float fogFar;

        float hash(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
        }

${ju}
        float onTerrain(vec2 p) {
          vec2 inside = step(abs(p), vec2(terrainSpan * 0.5));
          return inside.x * inside.y;
        }

        // The ground's height under a point, in metres. Beyond the terrain lies the deepest sea floor.
        float groundAt(vec2 p) {
          return mix(heightFloor, texture2D(heights, terrainUv(p, terrainSpan, terrainGrid)).r, onTerrain(p));
        }

        // 1 over open sea, 0 over water the island encloses. The terrain's sand channel is 1 everywhere the sea
        // reaches and 0 inland, so inland water is known from the terrain alone.
        float openSea(vec2 p) {
          return mix(1.0, texture2D(terrainData, terrainUv(p, terrainSpan, terrainGrid)).r, onTerrain(p));
        }

        // One travelling wave: its height, and how much it tilts the surface along x and z.
        vec3 wave(vec2 p, vec2 direction, float wavelength, float speed, float height) {
          float k = 6.2831853 / wavelength;
          float phase = dot(p, direction) * k + time * speed;
          return vec3(sin(phase) * height, cos(phase) * height * k * direction);
        }

        void main() {
          vec2 p = vWorld.xz;
          float ground = groundAt(p);
          // Water the island encloses lies still: small waves, no surf rolling in, a fine line at its edge.
          float open = openSea(p);

          // Three sets of waves crossing each other. Their summed tilt is what lights the surface, so the sea
          // shows moving wave faces: lit where they lean towards the sun, shaded where they lean away.
          vec3 waves = wave(p, normalize(vec2(0.82, 0.57)), 21.0, 0.9, 0.11)
            + wave(p, normalize(vec2(-0.45, 0.89)), 12.5, 1.25, 0.06)
            + wave(p, normalize(vec2(0.2, -0.98)), 6.5, 1.7, 0.025);
          waves *= mix(0.2, 1.0, open);
          vec3 normal = normalize(vec3(-waves.y, 1.0, -waves.z));

          // The waterline rises and falls with the waves passing over it.
          float depth = seaLevel + waves.x * 0.5 - ground;
          // How far it is to the waterline, in metres, from the slope of the sea bed here. Foam is measured in
          // metres so it is the same width on a shallow beach as on a steep one.
          float cell = terrainSpan / (terrainGrid - 1.0);
          vec2 slope = vec2(groundAt(p + vec2(cell, 0.0)) - groundAt(p - vec2(cell, 0.0)), groundAt(p + vec2(0.0, cell)) - groundAt(p - vec2(0.0, cell))) / (2.0 * cell);
          float toShore = depth / max(length(slope), 0.03);

          float clear = 1.0 - smoothstep(0.0, 2.6, depth);
          vec3 colour = mix(deep, shallow, clear);
          vec3 sun = normalize(sunDirection);
          float facing = dot(normal, sun);
          colour *= 0.74 + smoothstep(-0.1, 0.75, facing) * 0.5;

          // The low sun glances off wave faces turned the right way. It fades with distance, where single waves
          // are smaller than a pixel and would only flicker.
          vec3 toEye = normalize(cameraPosition - vWorld);
          float distanceToEye = length(cameraPosition - vWorld);
          float shine = pow(max(dot(reflect(-sun, normal), toEye), 0.0), 90.0);
          colour += glint * shine * 0.9 * (1.0 - smoothstep(70.0, 260.0, distanceToEye));
          // A broad warm sheen on the side the sun is setting, steady at any distance.
          float inSunPath = pow(max(dot(normalize(-toEye.xz), normalize(sunDirection.xz)), 0.0), 5.0);
          colour += glint * inSunPath * 0.14;

          // Foam: a narrow line at the waterline, and thin lines every few metres that roll in and fade.
          float uneven = noise(p * 0.11) * 0.45;
          float roll = fract(toShore / 4.2 + uneven + time * 0.11);
          float rollLine = smoothstep(0.0, 0.03, roll) * (1.0 - smoothstep(0.03, 0.11, roll));
          float rollZone = smoothstep(0.6, 1.6, toShore) * (1.0 - smoothstep(7.0, 15.0, toShore));
          float edge = smoothstep(0.0, 0.12, toShore) * (1.0 - smoothstep(0.25, 0.75, toShore + (noise(p * 0.9) - 0.5) * 0.25));
          float foamAmount = clamp(edge * mix(0.4, 0.85, open) + rollLine * rollZone * 0.45 * open, 0.0, 1.0);
          colour = mix(colour, foam, foamAmount);

          colour = mix(colour, farColour, smoothstep(fogNear * 2.0, fogFar * 1.6, distanceToEye) * 0.7);

          // The sheet fades to nothing at the very edge, so the line where it cuts the sand never shows as steps.
          // A hand's depth of water already hides what is under it.
          float opacity = mix(0.6, 0.97, smoothstep(0.0, 0.55, depth));
          float alpha = smoothstep(0.0, 0.1, depth) * max(opacity, foamAmount);
          gl_FragColor = vec4(colour, alpha);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `}),this.mesh=new lt(new Yn(Qh,Qh),this.material),this.mesh.name="sea",this.mesh.rotation.x=-Math.PI/2,this.mesh.position.y=e.waterY+.07,this.mesh.renderOrder=2,this.world.scene.add(this.mesh)}update(e,t,n){if(this.material.uniforms.time.value=t,!n?.body)return;const i=n.position,s=this.world.island.depthAt(i.x,i.z);if(s>ky){const a=Math.pow(1-Math.min(.045,s*.035),Math.min(2,e*60)),l=n.body.linvel();n.body.setLinvel({x:l.x*a,y:l.y,z:l.z*a},!0)}if(this.secondsUnder=s>zy?this.secondsUnder+e:0,this.secondsUnder>Gy){const a=this.world.getRespawnPose("landing");n.respawn(a.position,a.heading),n.audio?.impact?.(.65),this.secondsUnder=0}}}const Jh=-3;class Hy{constructor(e){this.world=e,this.groups=new Map,this.places=new Map,this.marks=new Map,this.grounds=[]}groundAt(e,t){for(const n of this.grounds){if(e<n.minX||e>n.maxX||t<n.minZ||t>n.maxZ)continue;const i=n.triangles;for(let s=0;s<i.length;s+=6){const a=(i[s+2]-i[s])*(t-i[s+1])-(i[s+3]-i[s+1])*(e-i[s]),l=(i[s+4]-i[s+2])*(t-i[s+3])-(i[s+5]-i[s+3])*(e-i[s+2]),c=(i[s]-i[s+4])*(t-i[s+5])-(i[s+1]-i[s+5])*(e-i[s+4]);if(a>=0&&l>=0&&c>=0||a<=0&&l<=0&&c<=0)return n.surface}}return null}rememberGround(e){const t=e.userData.surface;if(t!=="paved"&&t!=="dirt")throw new Error(`The stop ground "${e.name}" does not say whether it is paved or dirt.`);e.updateMatrixWorld(!0);const n=e.geometry.attributes.position,i=e.geometry.index,s=i?i.count:n.count,a=new Float32Array(s*2),l=new R,c={surface:t,triangles:a,minX:1/0,maxX:-1/0,minZ:1/0,maxZ:-1/0};for(let u=0;u<s;u+=1)l.fromBufferAttribute(n,i?i.getX(u):u).applyMatrix4(e.matrixWorld),a[u*2]=l.x,a[u*2+1]=l.z,c.minX=Math.min(c.minX,l.x),c.maxX=Math.max(c.maxX,l.x),c.minZ=Math.min(c.minZ,l.z),c.maxZ=Math.max(c.maxZ,l.z);this.grounds.push(c)}markOf(e,t){const n=this.marks.get(`${e}:${t}`);if(!n)throw new Error(`The stop "${e}" in the island model marks no place called "${t}".`);return n}placeOf(e){return this.places.get(e)||null}viewOf(e){const t=this.placeOf(e);if(!t)return null;const{middle:n,front:i,right:s}=t;return{position:new R(n.x+i.x*26+s.x*12,n.y+8,n.z+i.z*26+s.z*12),target:new R(n.x,n.y+4,n.z),fov:50}}build(){const e=[],t=[];for(const n of this.world.islandModel.children)n.name.startsWith("stop_")&&(n.isMesh?e.push(n):n.name.endsWith("_solids")&&t.push(n));for(const n of e)this.dress(n);for(const n of t)this.makeSolid(n);for(const[n,i]of this.groups){if(!i.userData.solid)throw new Error(`The stop "${n}" in the island model has parts but no list of solid boxes.`);this.world.scene.add(i)}}groupFor(e){if(!this.groups.has(e)){const t=new Ft;t.name=`stop_${e}`,this.groups.set(e,t)}return this.groups.get(e)}dress(e){const{stop:t,glow:n,flush:i}=e.userData;if(!t)throw new Error(`The stop part "${e.name}" does not say which stop it belongs to.`);const s=e.material.color.clone();if(Number.isFinite(n))e.material=new Ke({name:e.material.name,color:s.multiplyScalar(n)}),e.castShadow=!1,e.receiveShadow=!1;else if(i){const a=new li({name:e.material.name,color:s,side:yt});a.polygonOffset=!0,a.polygonOffsetFactor=Jh-i,a.polygonOffsetUnits=Jh-i,e.material=In(a),e.castShadow=!1,e.receiveShadow=!0,this.rememberGround(e)}else{const a=!!e.geometry.attributes.color;e.material=In(new li({name:e.material.name,color:s,vertexColors:a})),e.castShadow=!0,e.receiveShadow=!0}this.groupFor(t).add(e)}makeSolid(e){const t=e.name.slice(5,-7),n=e.userData.boxes;if(!Array.isArray(n)||n.length<7||n.length%7!==0)throw new Error(`The stop "${t}" lists its solid boxes as ${Array.isArray(n)?n.length:"no"} numbers; it takes seven a box.`);const i=e.userData.place;if(!Array.isArray(i)||i.length!==4)throw new Error(`The stop "${t}" does not say where it stands.`);this.places.set(t,{middle:new R(i[0],i[1],i[2]),front:new R(Math.sin(i[3]),0,Math.cos(i[3])),right:new R(Math.cos(i[3]),0,-Math.sin(i[3]))});for(const[a,l]of Object.entries(e.userData))if(a.startsWith("mark_")){if(!Array.isArray(l)||l.length!==6)throw new Error(`The stop "${t}" gives its mark "${a}" as ${Array.isArray(l)?l.length:"no"} numbers; it takes six.`);this.marks.set(`${t}:${a.slice(5)}`,{position:new R(l[0],l[1],l[2]),turn:l[3],width:l[4],height:l[5]})}const s=this.groupFor(t);for(let a=0;a<n.length;a+=7){const[l,c,u,f,o,h,d]=n.slice(a,a+7);this.world.physics.createFixedBox([l,c,u],[f,o,h],{debugName:`stop_${t}_solid_${a/7}`,visualName:s.name,rotation:[0,d,0],friction:.85,restitution:.02})}s.userData.solid=!0}}const Wy=.08,Xy=1.6,qy=1.3,so=140,Yy=.6,$y=3.8,Ky=1.05,jy=3.6,Zy=1.5,ro=520,eu=15,Qy=3.2,Jy=3.4,eM=7,tM=56;class nM{constructor(e){this.world=e,this.nextPiece=0,this.piecesLaid=0,this.last=null,this.drops=[],this.nextDrop=0,this.owed=[0,0,0,0],this.wasInWater=!1,this.dummy=new je,this.right=new R,this.forward=new R,this.turn=new pt,this.ahead=new R}build(){this.buildFoam(),this.buildDrops()}buildFoam(){const e=so*4,t=new xt;this.middle=new mt(new Float32Array(e*3),3),this.across=new mt(new Float32Array(e*3),3),this.laid=new mt(new Float32Array(e).fill(-1e3),1);for(const i of[this.middle,this.across,this.laid])i.setUsage(_u);t.setAttribute("position",this.middle),t.setAttribute("across",this.across),t.setAttribute("laid",this.laid);const n=[];for(let i=0;i<so;i+=1){const s=i*4;n.push(s,s+1,s+2,s+2,s+1,s+3)}t.setIndex(n),this.foamMaterial=new Rt({transparent:!0,depthWrite:!1,side:yt,polygonOffset:!0,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:{time:{value:0},life:{value:$y},halfWidthNew:{value:Ky},halfWidthOld:{value:jy},foam:{value:Xe.seaFoam.clone()}},vertexShader:`
        attribute vec3 across;
        attribute float laid;
        uniform float time;
        uniform float life;
        uniform float halfWidthNew;
        uniform float halfWidthOld;
        varying float vAge;
        varying float vEdge;
        varying float vHalfWidth;
        varying vec2 vPlace;
        void main() {
          vAge = (time - laid) / life;
          vEdge = across.y;
          // The band spreads fast at first and then slows, the way a wake does.
          float halfWidth = mix(halfWidthNew, halfWidthOld, sqrt(clamp(vAge, 0.0, 1.0)));
          vHalfWidth = halfWidth;
          vec3 place = position + vec3(across.x, 0.0, across.z) * across.y * halfWidth;
          vPlace = place.xz;
          gl_Position = projectionMatrix * viewMatrix * vec4(place, 1.0);
        }
      `,fragmentShader:`
        uniform vec3 foam;
        varying float vAge;
        varying float vEdge;
        varying float vHalfWidth;
        varying vec2 vPlace;

        float hash(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
        }

        void main() {
          if (vAge > 1.0) discard;
          // How far in from the rim of the band this point is, in metres, so the line of foam along each rim keeps
          // the same thickness while the band widens.
          float fromRim = (1.0 - abs(vEdge)) * vHalfWidth;
          // The line wanders a little more as it ages, like foam drifting, so it is never ruler straight.
          fromRim += (noise(vPlace * 0.55) - 0.5) * 0.9 * smoothstep(0.03, 0.5, vAge);
          float thickness = 0.1 + vAge * 0.16;
          float line = smoothstep(-0.02, 0.06, fromRim) * (1.0 - smoothstep(thickness, thickness + 0.16, fromRim));
          // The line is whole when new and breaks into dashes as it ages. The pattern is fixed to the water, so
          // the foam stays where it was laid.
          float patches = noise(vPlace * 0.9) * 0.6 + noise(vPlace * 3.1) * 0.4;
          line *= smoothstep(vAge * 0.8 - 0.25, vAge * 0.8, patches);
          // The newest stretch fades in, so the lines begin softly behind the car and not as a cut end beside it.
          float amount = line * 0.9 * smoothstep(0.0, 0.07, vAge) * (1.0 - smoothstep(0.35, 1.0, vAge));
          gl_FragColor = vec4(foam, amount);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `}),this.foamMesh=new lt(t,this.foamMaterial),this.foamMesh.name="sea_wake",this.foamMesh.frustumCulled=!1,this.foamMesh.renderOrder=3,this.world.scene.add(this.foamMesh)}buildDrops(){this.dropMesh=new _n(new Ol(1,0).scale(1,1,Qy),new Ke({color:Xe.seaFoam.clone().lerp(Xe.seaShallow,.18)}),ro),this.dropMesh.name="sea_spray",this.dropMesh.frustumCulled=!1,this.dummy.scale.setScalar(0),this.dummy.updateMatrix();for(let e=0;e<ro;e+=1)this.drops.push({life:0,span:1,size:0,position:new R,velocity:new R}),this.dropMesh.setMatrixAt(e,this.dummy.matrix);this.dropMesh.count=0,this.world.scene.add(this.dropMesh)}update(e,t,n){this.foamMaterial.uniforms.time.value=t,n?.body&&this.follow(e,t,n),this.moveDrops(e)}follow(e,t,n){const i=this.world.island,s=i.waterY+.1,a=n.body.translation(),l=n.body.linvel(),c=Math.hypot(l.x,l.z),u=i.depthAt(a.x,a.z),f=u>Wy&&u<Xy&&a.y-i.waterY<qy;if(!f||c<Zy){this.last=null,this.wasInWater=f;return}const o=n.body.rotation();if(this.turn.set(o.x,o.y,o.z,o.w),this.right.set(1,0,0).applyQuaternion(this.turn),this.forward.set(0,0,1).applyQuaternion(this.turn),!this.wasInWater&&c>eM)for(let p=0;p<tM;p+=1){const _=Math.random()*2-1;this.throwDrop(a.x+this.forward.x*2.2+this.right.x*_*1.1,s,a.z+this.forward.z*2.2+this.right.z*_*1.1,l.x*.55+this.right.x*_*c*.22,2.5+Math.random()*Math.min(6,c*.3),l.z*.55+this.right.z*_*c*.22,.035+Math.random()*.04)}this.wasInWater=!0;const h=l.z/c,d=-l.x/c;if(!this.last)this.last={x:a.x,z:a.z,acrossX:h,acrossZ:d,at:t};else if(Math.hypot(a.x-this.last.x,a.z-this.last.z)>=Yy){const p={x:a.x,z:a.z,acrossX:h,acrossZ:d,at:t};this.layFoam(this.last,p,s),this.last=p}rn.forEach((p,_)=>{const g=a.x+this.right.x*p.x+this.forward.x*p.z,m=a.z+this.right.z*p.x+this.forward.z*p.z;if(i.depthAt(g,m)<.04)return;this.owed[_]+=c*e*Jy*Math.min(1.5,.6+u);const x=Math.sign(p.x);for(;this.owed[_]>=1;){this.owed[_]-=1;const M=.15+Math.random()*.45,S=.5+Math.random()*(1+c*.14),E=.6+c*.05;this.throwDrop(g+(Math.random()-.5)*.5,s,m+(Math.random()-.5)*.5,l.x*M+this.right.x*x*S+(Math.random()-.5)*E,1+Math.random()*(1+c*.2),l.z*M+this.right.z*x*S+(Math.random()-.5)*E,.028+Math.random()*.03)}})}layFoam(e,t,n){const i=this.nextPiece*4;this.nextPiece=(this.nextPiece+1)%so,this.piecesLaid+=1,[e,e,t,t].forEach((s,a)=>{const l=a%2===0?-1:1;this.middle.setXYZ(i+a,s.x,n,s.z),this.across.setXYZ(i+a,s.acrossX,l,s.acrossZ),this.laid.setX(i+a,s.at)}),this.middle.needsUpdate=!0,this.across.needsUpdate=!0,this.laid.needsUpdate=!0}throwDrop(e,t,n,i,s,a,l){const c=this.drops[this.nextDrop];this.nextDrop=(this.nextDrop+1)%ro,c.position.set(e,t,n),c.velocity.set(i,s,a),c.size=l,c.span=2*s/eu+.05,c.life=c.span}moveDrops(e){let t=!1,n=-1;this.drops.forEach((i,s)=>{if(i.life<=0)return;i.life-=e,i.velocity.y-=eu*e,i.position.addScaledVector(i.velocity,e);const a=Math.max(0,i.life/i.span);this.dummy.position.copy(i.position),this.dummy.lookAt(this.ahead.copy(i.position).add(i.velocity)),this.dummy.scale.setScalar(i.life>0?i.size*Math.min(1,a*2.2):0),this.dummy.updateMatrix(),this.dropMesh.setMatrixAt(s,this.dummy.matrix),t=!0,i.life>0&&(n=s)}),t&&(this.dropMesh.instanceMatrix.needsUpdate=!0),this.dropMesh.count=n+1}}const iM="education",tu="EnvLandmark_library",sM=[{name:"walls",centre:[0,6.2,2.4],size:[17.6,12.4,11.4]},{name:"plinth",centre:[0,.29,1],size:[18.6,.58,14.4]}];class rM{constructor(e){this.world=e}build(){for(const e of il)this.createZone(e)}createZone(e){const t={...e,position:new R(e.position[0],e.position[1],e.position[2]),visited:!1};this.world.zones.push(t);const n=new Ft;n.name=`ZONE_${e.id}_${e.name.replace(/\s+/g,"_")}`,n.position.copy(t.position),t.id===iM&&this.addFccBuilding(n,t),this.world.scene.add(n)}addFccBuilding(e,t){const n=this.world.cloneEnvironmentAsset(tu);if(!n)throw new Error(`The FCC building model (${tu}) is missing from the loaded models.`);const i=this.mergeStaticMeshes(n,t.id);i.traverse(l=>{l.isMesh&&(l.castShadow=!0,l.receiveShadow=!0,In(l.material))}),e.add(i);const s=this.world.stops.placeOf(t.id);if(!s)throw new Error("The island model has no plot for the university, so the FCC building has nowhere to stand.");const a=Math.atan2(s.front.x,s.front.z)+Math.PI;e.position.set(s.middle.x,s.middle.y,s.middle.z),e.rotation.y=a;for(const l of sM){const[c,u,f]=l.centre;this.world.physics.createFixedBox([s.middle.x+c*Math.cos(a)+f*Math.sin(a),s.middle.y+u,s.middle.z-c*Math.sin(a)+f*Math.cos(a)],l.size,{debugName:`ZONE_${t.id}_${l.name}`,visualName:i.name,rotation:[0,a,0],friction:.85,restitution:.02})}}mergeStaticMeshes(e,t){e.updateMatrixWorld(!0);const n=new Map,i=[];e.traverse(a=>{if(!a.isMesh||!a.geometry||Array.isArray(a.material)){a.isMesh&&i.push(a.clone());return}const l=a.material,c=a.geometry.clone();c.applyMatrix4(a.matrixWorld);const u=`${oM(l)}:${aM(c)}`;n.has(u)||n.set(u,{material:l,geometries:[]}),n.get(u).geometries.push(c)});const s=new Ft;s.name=`VIS_Landmark_${t}`;for(const[a,l]of Array.from(n.values()).entries()){const c=l.geometries.length===1?l.geometries[0]:ra(l.geometries,!1);if(!c){for(const f of l.geometries)f.dispose();continue}const u=new lt(c,l.material);u.name=`FCCStaticMaterial_${a}`,u.castShadow=!1,u.receiveShadow=!0,s.add(u)}for(const a of i)s.add(a);return s.children.length?s:e}}function aM(r){const e=Object.entries(r.attributes).map(([t,n])=>`${t}:${n.itemSize}:${n.normalized?1:0}:${n.array?.constructor?.name||"array"}`).sort().join("|");return`${r.index?"indexed":"plain"}:${e}`}function oM(r){return[r.type,r.color?.getHexString?.()||"",r.emissive?.getHexString?.()||"",r.emissiveIntensity??"",r.roughness??"",r.metalness??"",r.opacity??1,r.transparent?1:0,r.side??on,r.vertexColors?1:0,r.alphaTest??0,lM(r.map)].join(":")}function lM(r){return r?r.source?.uuid||r.image?.src||r.uuid:""}const $i={road:{id:"road",label:"road",forwardGrip:1,sideGrip:1,engineFactor:1,topSpeedFactor:1,drag:1,dustColor:7299664,skidColor:1446928,skidMarks:!0},grass:{id:"grass",label:"grass",forwardGrip:.86,sideGrip:.72,engineFactor:.92,topSpeedFactor:.86,drag:.988,dustColor:7244866,skidColor:2504733,skidMarks:!1},sand:{id:"sand",label:"sand",forwardGrip:.72,sideGrip:.56,engineFactor:.76,topSpeedFactor:.68,drag:.965,dustColor:13804911,skidColor:9265976,skidMarks:!1},shore:{id:"shore",label:"shore",forwardGrip:.68,sideGrip:.48,engineFactor:.7,topSpeedFactor:.58,drag:.948,dustColor:10213071,skidColor:7315872,skidMarks:!1},water:{id:"water",label:"water",forwardGrip:.38,sideGrip:.28,engineFactor:.42,topSpeedFactor:.36,drag:1,dustColor:12124144,skidColor:8313812,skidMarks:!1}},nu={avenue:{label:"avenue asphalt",forwardGrip:1.03,sideGrip:1.02,engineFactor:1.02,topSpeedFactor:1.03,dustColor:7695194,skidColor:1315343,audioId:"avenue-road"},street:{label:"street asphalt",forwardGrip:1,sideGrip:.98,engineFactor:1,topSpeedFactor:1,dustColor:7299664,skidColor:1446928,audioId:"road"},plaza:{label:"plaza stone",forwardGrip:.94,sideGrip:1.06,engineFactor:.96,topSpeedFactor:.9,dustColor:12166522,skidColor:6248525,audioId:"plaza-road",roughnessFeedback:.26},security:{label:"scanner asphalt",forwardGrip:1.02,sideGrip:.92,engineFactor:1.03,topSpeedFactor:1.02,dustColor:3828599,skidColor:528404,audioId:"security-road",roughnessFeedback:.18},dirt:{label:"farm dirt track",forwardGrip:.78,sideGrip:.58,engineFactor:.82,topSpeedFactor:.72,drag:.975,dustColor:11695676,skidColor:7030824,skidMarks:!1,audioId:"dirt-road",effectId:"dirt-road",roughnessFeedback:.62},bridge:{label:"pier deck",forwardGrip:.96,sideGrip:.93,engineFactor:.96,topSpeedFactor:.88,dustColor:8038823,skidColor:3034443,audioId:"bridge-road",roughnessFeedback:.34}};class cM{constructor({scene:e,physics:t,environmentAssets:n,islandModel:i}){this.scene=e,this.physics=t,this.environmentAssets=n,this.islandModel=i,this.zones=[],this.surfaceState={label:"land",inWater:!1,nearShore:!1},this.checkpoints=wn.map(([s,a,l])=>new R(s,a,l)),this.landscapeQuality=this.readLandscapeQuality(),this.circuit={active:!1,startedAt:0,checkpoint:0,checkpointEvents:0,lastCheckpointAt:0,lastCheckpointIndex:0,lastCheckpointTime:0,checkpointPulse:0,finishedCount:0,lastLap:0,summaryUntil:0,best:Number(localStorage.getItem("portfolio-drive-best-lap")||0)},this.build()}build(){this.island=new dy(this,this.islandModel),this.sea=new Vy(this),this.wake=new nM(this),this.grass=new Ty(this),this.lamps=new Dy(this),this.stops=new Hy(this),this.scenery=new By(this),this.zonesSystem=new rM(this),this.circuitMarkers=new yy(this),this.atmosphere=new fy(this),this.potatoFarm=new vy(this),this.island.build(),this.sea.build(),this.wake.build(),this.grass.build(),this.lamps.build(),this.stops.build(),this.scenery.build(),this.zonesSystem.build(),this.circuitMarkers.build(),this.atmosphere.build(),this.potatoFarm.build()}cloneEnvironmentAsset(e){return this.environmentAssets?.clone?.(e)||null}readLandscapeQuality(){const e=localStorage.getItem("portfolio-drive-landscape-quality"),t=hM();return Us[e]?e:t?"low":"medium"}getQualityProfile(){return Us[this.landscapeQuality]||Us.medium}setLandscapeQuality(e){return Us[e]?(this.landscapeQuality=e,localStorage.setItem("portfolio-drive-landscape-quality",e),this.atmosphere.applyQuality(),this.grass.applyQuality(),this.onQualityChange?.(e),this.landscapeQuality):this.landscapeQuality}cycleLandscapeQuality(){const e=no.indexOf(this.landscapeQuality);return this.setLandscapeQuality(no[(e+1)%no.length])}nearestZone(e){let t=null;for(const n of this.zones){const i=e.distanceTo(n.position);i<=n.radius+4&&(!t||i<t.distance)&&(t={zone:n,distance:i})}return t}getRespawnPose(e="landing"){const t=this.getWrittenRespawnPose(e),n=this.island.roadPoseNear(t.position.x,t.position.z,t.heading);return n?{position:new R(n.x,this.island.heightAt(n.x,n.z)+1.05,n.z),heading:n.heading}:t}getWrittenRespawnPose(e){const t=this.zones.find(s=>s.id===e)||this.zones.find(s=>s.id==="landing");if(!t)throw new Error("The world has no start to put the car at.");const n=this.stops.placeOf(t.id);if(n)return{position:new R(n.middle.x+n.front.x*14,n.middle.y+1.08,n.middle.z+n.front.z*14),heading:Math.atan2(-n.right.x,-n.right.z)};const i=sl[t.id]?.respawn;if(!i)throw new Error(`The place "${t.id}" is not built and has no pose written for the car.`);return{position:ao(i.position),heading:i.heading}}getPresentationPose(e="landing"){const t=this.zones.find(l=>l.id===e)||this.zones.find(l=>l.id==="landing");if(!t)return{position:new R(7.5,7.2,9.5),target:new R(0,2.4,0),fov:42};const n=this.stops?.viewOf(t.id);if(n)return n;const i=sl[t.id]||{},s=i.camera?ao(i.camera):t.position.clone().add(new R(7.5,7.2,9.5)),a=i.target?ao(i.target):t.position.clone().add(new R(0,2.4,0));return{position:s,target:a,fov:i.fov??42}}getSurfaceInfo(e){if(!e)return $i.road;const t=this.island.depthAt(e.x,e.z),n=this.island.roadAt(e.x,e.z),i=n?null:this.stops.groundAt(e.x,e.z);let s=$i.grass;return t>.12?s=$i.water:n?s=iu(n):i?s=iu({id:"forecourt",name:"forecourt",hierarchy:i==="dirt"?"dirt":"street"}):t>-.3?s=$i.shore:this.island.sandAt(e.x,e.z)>.5&&(s=$i.sand),this.surfaceState={label:s.label,inWater:s.id==="water",nearShore:s.id==="shore"||s.id==="sand",onRoad:!!n,roadId:n?.id||null,roadHierarchy:n?.hierarchy||null,audioId:s.audioId||s.id,effectId:s.effectId||s.id},s}startCircuit(e){this.circuit.active=!0,this.circuit.startedAt=e,this.circuit.checkpoint=0,this.circuit.checkpointEvents=0,this.circuit.lastCheckpointAt=0,this.circuit.lastCheckpointIndex=0,this.circuit.lastCheckpointTime=0,this.circuit.checkpointPulse=0,this.circuit.lastLap=0,this.circuit.summaryUntil=0}updateCircuit(e,t){if(!this.circuit.active)return null;const n=this.checkpoints[this.circuit.checkpoint+1];if(!n||e.distanceTo(n)>10)return null;if(this.circuit.checkpoint+=1,this.circuit.checkpointEvents+=1,this.circuit.lastCheckpointAt=t,this.circuit.lastCheckpointIndex=this.circuit.checkpoint,this.circuit.lastCheckpointTime=t-this.circuit.startedAt,this.circuit.checkpointPulse=1,this.circuit.checkpoint>=this.checkpoints.length-1){const i=t-this.circuit.startedAt;return this.circuit.active=!1,this.circuit.checkpoint=0,this.circuit.finishedCount+=1,this.circuit.lastLap=i,this.circuit.summaryUntil=t+4,(!this.circuit.best||i<this.circuit.best)&&(this.circuit.best=i,localStorage.setItem("portfolio-drive-best-lap",String(i))),{finished:!0,lap:i}}return{checkpoint:this.circuit.checkpoint}}update(e,t,n,i){this.sea.update(e,t,i),this.wake.update(e,t,i),this.grass.update(t,n),this.lamps.update(i),this.updateCircuitFeedback(e),this.circuitMarkers.update(t),this.atmosphere.update(e,t),this.potatoFarm.update(e)}updateCircuitFeedback(e){this.circuit.checkpointPulse>0&&(this.circuit.checkpointPulse=Math.max(0,this.circuit.checkpointPulse-e*1.75))}}function hM(){const r=window.innerWidth<=760,e=window.matchMedia?.("(pointer: coarse)")?.matches===!0,t=navigator.maxTouchPoints>1;return r||e||t}function iu(r){const e=nu[r.hierarchy]||nu.street;return{...$i.road,...e,id:"road",roadId:r.id,roadName:r.name,roadHierarchy:r.hierarchy,audioId:e.audioId||"road",effectId:e.effectId||e.audioId||"road"}}function ao(r){return new R(r[0],r[1],r[2])}class uM{constructor({game:e,achievements:t,audio:n}){this.game=e,this.achievements=t,this.audio=n,this.projectIndex=0,this.activeTab="options",this.mapState={scale:1.1,x:0,y:0,dragging:!1,lastX:0,lastY:0},this.lastNotification={message:"",time:0},this.refs={loading:document.getElementById("loading"),titleScreen:document.getElementById("title-screen"),startButton:document.getElementById("start-button"),zoneReadout:document.getElementById("zone-readout"),speedReadout:document.getElementById("speed-readout"),prompt:document.getElementById("interaction-prompt"),promptTitle:document.getElementById("prompt-title"),promptAction:document.getElementById("prompt-action"),promptLinks:document.getElementById("prompt-links"),circuitStatus:document.getElementById("circuit-status"),circuitProgress:document.getElementById("circuit-progress"),circuitTime:document.getElementById("circuit-time"),circuitBest:document.getElementById("circuit-best"),panel:document.getElementById("panel"),panelTitle:document.getElementById("panel-title"),panelBody:document.getElementById("panel-body"),panelActions:document.getElementById("panel-actions"),panelClose:document.getElementById("panel-close"),menu:document.getElementById("menu"),menuButton:document.getElementById("menu-button"),menuClose:document.getElementById("menu-close"),menuContent:document.getElementById("menu-content"),mapModal:document.getElementById("map-modal"),mapButton:document.getElementById("map-button"),mapClose:document.getElementById("map-close"),worldMap:document.getElementById("world-map"),worldMapLayer:document.getElementById("world-map-layer"),mapZoomIn:document.getElementById("map-zoom-in"),mapZoomOut:document.getElementById("map-zoom-out"),mapReset:document.getElementById("map-reset"),mapStatus:document.getElementById("map-status"),minimap:document.getElementById("minimap"),minimapWorld:document.getElementById("minimap-world"),notifications:document.getElementById("notifications"),soundButton:document.getElementById("sound-button")},this.setup()}setup(){this.refs.startButton.addEventListener("click",()=>this.game.startDriving()),this.refs.panelClose.addEventListener("click",()=>this.closePanel()),this.refs.menuButton.addEventListener("click",()=>this.toggleMenu()),this.refs.menuClose.addEventListener("click",()=>this.closeMenu()),this.refs.mapButton.addEventListener("click",()=>this.toggleMap()),this.refs.mapClose.addEventListener("click",()=>this.closeMap()),this.refs.mapZoomIn.addEventListener("click",()=>this.zoomMap(.22)),this.refs.mapZoomOut.addEventListener("click",()=>this.zoomMap(-.22)),this.refs.mapReset.addEventListener("click",()=>this.resetMapView()),this.setupMapDrag(),this.refs.soundButton.addEventListener("click",()=>{this.audio.resume();const e=this.audio.toggleMute();this.refs.soundButton.textContent=e?"Muted":"Sound",this.notify(e?"Sound muted":"Sound enabled")}),document.querySelectorAll(".menu-tabs button").forEach(e=>{e.addEventListener("click",()=>{this.activeTab=e.dataset.tab,this.renderMenu()})}),this.achievements.onUnlock=e=>{this.notify(`Achievement unlocked: ${e.title}`)},this.renderMap(),this.renderMinimap(),this.renderMenu()}markLoaded(){this.refs.loading.classList.add("is-hidden")}hideTitle(){this.refs.titleScreen.hidden=!0,document.body.classList.add("is-driving")}showPrompt(e){if(!e||this.isPanelOpen()){this.refs.prompt.hidden=!0;return}if(this.refs.prompt.dataset.zoneId!==e.id){this.refs.prompt.dataset.zoneId=e.id,this.refs.prompt.style.setProperty("--zone-color",e.color||"#7cffb2"),this.refs.promptTitle.textContent=e.name,Yi(this.refs.promptLinks);for(const n of e.actions||[])this.refs.promptLinks.append(au(n));this.refs.promptLinks.hidden=!e.actions?.length}const t=ru(e,this.game);this.refs.promptAction.textContent=t,this.refs.promptAction.hidden=!t,this.refs.prompt.hidden=!1}hasMore(e){return!!ru(e,this.game)}hidePrompt(){this.refs.prompt.hidden=!0}openZone(e){if(this.audio.click(),this.achievements.visitZone(e),e.id==="security"&&this.achievements.unlock("security_scan"),this.game.recordZoneVisit(e),e.startsCircuit&&this.game.startCircuit(),e.projectGallery){this.openProjectGallery(e);return}this.preparePanel(e,e.startsCircuit?"circuit":"terminal");for(const t of this.game.getZoneBlocks(e)){if(t.heading){const n=document.createElement("h3");n.textContent=t.heading,this.refs.panelBody.append(n)}if(t.note){const n=document.createElement("p");n.className="panel-note",n.textContent=t.note,this.refs.panelBody.append(n)}for(const n of t.lines){const i=document.createElement("p");i.textContent=n,this.refs.panelBody.append(i)}}if(e.potatoFarm){const t=oo("Summon Potato",()=>this.game.summonPotato());this.refs.panelActions.append(t)}this.addActions(e.actions||[]),this.showPanel()}openProjectGallery(e){this.preparePanel(e,"gallery");const t=this.game.content.projects;if(!t.length){const c=document.createElement("p");c.textContent="The projects could not be loaded. They are on the projects page.",this.refs.panelBody.append(c),this.addActions(e.actions||[]),this.showPanel();return}const n=t[this.projectIndex%t.length],i=document.createElement("span");i.className="project-counter",i.textContent=`${this.projectIndex+1} / ${t.length}`;const s=document.createElement("h3");s.textContent=n.title,this.refs.panelBody.append(i,s);for(const c of[n.meta,n.text]){if(!c)continue;const u=document.createElement("p");u.textContent=c,this.refs.panelBody.append(u)}const a=oo("Previous",()=>{this.projectIndex=(this.projectIndex-1+t.length)%t.length,this.openProjectGallery(e)}),l=oo("Next",()=>{this.projectIndex=(this.projectIndex+1)%t.length,this.openProjectGallery(e)});this.refs.panelActions.append(a,l),n.href&&this.addActions([{label:`Open ${n.title}`,href:n.href}]),this.addActions(e.actions||[]),this.showPanel()}showPanel(){this.refs.panel.hidden=!1,this.refs.panelBody.scrollTop=0}preparePanel(e,t){this.refs.panel.dataset.zoneId=e.id,this.refs.panel.dataset.panelMode=t,this.refs.panel.style.setProperty("--zone-color",e.color||"#68d8ff"),this.refs.panelTitle.textContent=e.name,Yi(this.refs.panelBody),Yi(this.refs.panelActions)}addActions(e){for(const t of e)this.refs.panelActions.append(au(t))}closePanel(){this.refs.panel.hidden=!0}closePanelAwayFrom(e){!this.refs.panel.hidden&&this.refs.panel.dataset.zoneId!==e?.id&&this.closePanel()}isBlocking(){return!this.refs.menu.hidden||!this.refs.mapModal.hidden}isPanelOpen(){return!this.refs.panel.hidden||!this.refs.menu.hidden||!this.refs.mapModal.hidden}toggleMenu(){this.refs.menu.hidden?this.openMenu():this.closeMenu()}openMenu(){this.audio.click(),this.refs.menu.hidden=!1,this.renderMenu()}closeMenu(){this.refs.menu.hidden=!0}toggleMap(){this.refs.mapModal.hidden?this.openMap():this.closeMap()}openMap(){this.audio.click(620),this.refs.mapModal.hidden=!1,this.renderMap()}closeMap(){this.refs.mapModal.hidden=!0}setupMapDrag(){const e=this.refs.worldMap;e.addEventListener("pointerdown",n=>{n.target.closest(".map-pin")||(this.mapState.dragging=!0,this.mapState.lastX=n.clientX,this.mapState.lastY=n.clientY,e.setPointerCapture(n.pointerId))}),e.addEventListener("pointermove",n=>{if(!this.mapState.dragging)return;const i=n.clientX-this.mapState.lastX,s=n.clientY-this.mapState.lastY;this.mapState.lastX=n.clientX,this.mapState.lastY=n.clientY,this.mapState.x+=i,this.mapState.y+=s,this.applyMapTransform()});const t=n=>{this.mapState.dragging=!1,e.hasPointerCapture(n.pointerId)&&e.releasePointerCapture(n.pointerId)};e.addEventListener("pointerup",t),e.addEventListener("pointercancel",t),e.addEventListener("wheel",n=>{n.preventDefault(),this.zoomMap(n.deltaY>0?-.12:.12)},{passive:!1})}zoomMap(e){this.mapState.scale=Math.max(.8,Math.min(2.4,this.mapState.scale+e)),this.applyMapTransform()}resetMapView(){this.mapState={scale:1.1,x:0,y:0,dragging:!1,lastX:0,lastY:0},this.applyMapTransform()}applyMapTransform(){this.refs.worldMapLayer.style.transform=`translate(${this.mapState.x}px, ${this.mapState.y}px) scale(${this.mapState.scale})`}renderMenu(){document.querySelectorAll(".menu-tabs button").forEach(e=>{e.classList.toggle("is-active",e.dataset.tab===this.activeTab)}),Yi(this.refs.menuContent),this.activeTab==="options"?this.renderOptions():this.activeTab==="controls"?this.renderControls():this.activeTab==="achievements"?this.renderAchievements():this.renderAbout()}renderOptions(){const e=document.createElement("div");e.className="menu-grid",e.append(Ls("Respawn","Move the car back to the start.",()=>{this.game.respawn(),this.closeMenu()}),Ls("Sound",this.audio.muted?"Muted.":"On.",()=>{const t=this.audio.toggleMute();this.refs.soundButton.textContent=t?"Muted":"Sound",this.renderMenu()}),Ls("Headlights",this.game.vehicle.headlightsOn?"On.":"Off.",()=>{this.game.vehicle.toggleHeadlights(),this.renderMenu()}),Ls("Landscape Quality",`${su(this.game.world.landscapeQuality)}. Low draws less grass, cloud, shadow and glow.`,()=>{const t=this.game.world.cycleLandscapeQuality();this.renderMenu(),this.notify(`Landscape quality: ${su(t)}`)}),Ls("Reset Achievements","Clear local achievement progress for this browser.",()=>{this.achievements.reset(),this.renderMenu(),this.notify("Achievements reset")})),this.refs.menuContent.append(e)}renderControls(){const e=[["WASD / Arrows","Drive"],["Shift","Boost"],["S / Down","Brake, then reverse"],["Space","Handbrake drift"],["B","Brake without reversing"],["W + S from rest","Charge burnout, release S for wheelie"],["F","Jump"],["H","Headlights"],["E / Enter","Read more at a stop"],["P","Summon potato at the farm"],["M","Map"],["R","Respawn"],["Mouse drag","Move camera"],["Gamepad","Left stick, A interact, B boost, LT brake, Y jump"]],t=document.createElement("div");t.className="control-grid";for(const[n,i]of e){const s=document.createElement("span");s.textContent=n;const a=document.createElement("strong");a.textContent=i,t.append(s,a)}this.refs.menuContent.append(t)}renderAchievements(){const e=this.achievements.getProgress(),t=document.createElement("p");t.className="panel-muted",t.textContent=`${e.unlocked}/${e.total} unlocked. Distance driven: ${Math.round(e.distance)} m.`;const n=document.createElement("div");n.className="achievement-list";for(const i of this.achievements.definitions){const s=document.createElement("div");s.className="achievement",s.classList.toggle("is-unlocked",this.achievements.unlocked.has(i.id));const a=document.createElement("strong");a.textContent=i.title;const l=document.createElement("span");l.textContent=i.description,s.append(a,l),n.append(s)}this.refs.menuContent.append(t,n)}renderAbout(){const e=["The island is modelled in Blender and drawn with Three.js. Rapier does the driving physics and Howler the sound.","Every stop links to a page of the portfolio."];for(const t of e){const n=document.createElement("p");n.textContent=t,this.refs.menuContent.append(n)}}renderMap(){Yi(this.refs.worldMapLayer),this.renderMapBase(this.refs.worldMapLayer,"map");for(const e of il){const t=document.createElement("button");t.type="button",t.className="map-pin";const n=Ki(e.position[0],e.position[2]);t.style.left=`${n.x}%`,t.style.top=`${n.y}%`,t.style.setProperty("--pin-color",e.color),t.dataset.zoneId=e.id,t.textContent=e.name,t.title=e.name,t.addEventListener("click",()=>{this.game.respawn(e.id),this.closeMap()});const i=document.createElement("span");i.className=`map-pin-name ${e.position[0]<0?"is-left":"is-right"}`,i.textContent=e.name,i.style.left=`${n.x}%`,i.style.top=`${n.y}%`,i.style.setProperty("--pin-color",e.color),this.refs.worldMapLayer.append(t,i)}this.mapPlayer=document.createElement("span"),this.mapPlayer.className="map-player",this.refs.worldMapLayer.append(this.mapPlayer),this.applyMapTransform()}renderMinimap(){Yi(this.refs.minimapWorld),this.renderMapBase(this.refs.minimapWorld,"minimap");for(const e of il){const t=document.createElement("span");t.className="minimap-pin";const n=Ki(e.position[0],e.position[2]);t.style.left=`${n.x}%`,t.style.top=`${n.y}%`,t.style.setProperty("--pin-color",e.color),this.refs.minimapWorld.append(t)}this.minimapPlayer=document.createElement("span"),this.minimapPlayer.className="minimap-player",this.refs.minimapWorld.append(this.minimapPlayer)}renderMapBase(e,t){const n=document.createElementNS("http://www.w3.org/2000/svg","svg");n.setAttribute("class",`${t}-island-svg`),n.setAttribute("viewBox","0 0 100 100"),n.setAttribute("aria-hidden","true");const i=this.game.world.island,s=[["shallows",i.outlineAtDepth(1.2)],["beach",i.outlineAtDepth(0)],["land",i.outlineAtDepth(-.5)]],a=i.inlandWaterOutline();a&&s.push(["water",a]);for(const[l,c]of s){const u=document.createElementNS("http://www.w3.org/2000/svg","polygon");u.setAttribute("class",`map-island-${l}`),u.setAttribute("points",c.map(([f,o])=>{const h=Ki(f,o);return`${h.x.toFixed(2)},${h.y.toFixed(2)}`}).join(" ")),n.append(u)}e.append(n),e.append(dM(t))}update({speed:e,activeZone:t,circuit:n}){this.refs.speedReadout.textContent=`${Math.round(Math.abs(e)*3.6)} km/h`,this.refs.zoneReadout.textContent=t?t.name:"",this.refs.zoneReadout.hidden=!t,this.refs.soundButton.textContent=this.audio.muted?"Muted":"Sound";const i=this.updateCircuitStatus(n);n?.active?this.hidePrompt():this.showPrompt(t),!i&&this.refs.circuitStatus&&(this.refs.circuitStatus.hidden=!0),this.updateMapMarkers(t)}updateCircuitStatus(e){if(!this.refs.circuitStatus||!e)return!1;const t=Math.max(1,this.game.world.checkpoints.length-1),n=this.game.ticker?.elapsed||0,i=!e.active&&e.summaryUntil&&n<e.summaryUntil;if(!e.active&&!i)return this.refs.circuitStatus.hidden=!0,this.refs.circuitStatus.classList.remove("is-pulsing"),!1;const s=Math.min(e.checkpoint+1,t),a=e.active?Math.max(0,n-e.startedAt):e.lastLap||0,l=e.active&&e.lastCheckpointTime?`Split ${lo(e.lastCheckpointTime)}`:lo(a);return this.refs.circuitProgress.textContent=e.active?`Checkpoint ${s}/${t}`:"Circuit complete",this.refs.circuitTime.textContent=l,this.refs.circuitBest.textContent=e.best?`Best ${lo(e.best)}`:"",this.refs.circuitStatus.hidden=!1,this.refs.circuitStatus.classList.toggle("is-pulsing",(e.checkpointPulse||0)>.22),!0}updateMapMarkers(e){const t=this.game.vehicle.position,n=Ki(t.x,t.z),i=this.game.vehicle.heading||0;this.mapPlayer&&(this.mapPlayer.style.left=`${n.x}%`,this.mapPlayer.style.top=`${n.y}%`,this.mapPlayer.style.transform=`translate(-50%, -50%) rotate(${i}rad)`),this.minimapPlayer&&(this.minimapPlayer.style.left=`${n.x}%`,this.minimapPlayer.style.top=`${n.y}%`,this.minimapPlayer.style.transform=`translate(-50%, -50%) rotate(${i}rad)`);const s=e?.id||null;document.querySelectorAll(".map-pin").forEach(a=>{a.classList.toggle("is-active",!!(s&&a.dataset.zoneId===s))})}notify(e){const t=performance.now();if(e===this.lastNotification.message&&t-this.lastNotification.time<950)return;this.lastNotification={message:e,time:t};const n=document.createElement("div");n.className="notification",n.textContent=e,this.refs.notifications.append(n),setTimeout(()=>n.classList.add("is-visible"),20),setTimeout(()=>{n.classList.remove("is-visible"),setTimeout(()=>n.remove(),260)},3600)}}function Ki(r,e){const t=sn*2+Hr*2;return{x:(r+sn+Hr)/t*100,y:(e+sn+Hr)/t*100}}function dM(r){const e=sn*2+Hr*2,t=document.createElementNS("http://www.w3.org/2000/svg","svg");t.setAttribute("class",`${r}-roads-svg`),t.setAttribute("viewBox","0 0 100 100"),t.setAttribute("aria-hidden","true");const n=r==="map"?5.2:8.6,i=r==="map"?1.6:3.4;for(const s of Ix){const a=s.closed?[...s.points,s.points[0]]:s.points,l=document.createElementNS("http://www.w3.org/2000/svg","polyline");l.setAttribute("class",`${r}-road-underlay ${r}-road-${s.hierarchy}`),l.setAttribute("points",a.map(([u,f])=>{const o=Ki(u,f);return`${o.x.toFixed(2)},${o.y.toFixed(2)}`}).join(" ")),l.setAttribute("stroke-width",`${(s.width+n)/e*100}`),t.append(l);const c=document.createElementNS("http://www.w3.org/2000/svg","polyline");c.setAttribute("class",`${r}-road-line ${r}-road-${s.hierarchy}`),c.setAttribute("points",a.map(([u,f])=>{const o=Ki(u,f);return`${o.x.toFixed(2)},${o.y.toFixed(2)}`}).join(" ")),c.setAttribute("stroke-width",`${(s.width+i)/e*100}`),t.append(c)}return t}function Yi(r){for(;r.firstChild;)r.removeChild(r.firstChild)}function oo(r,e){const t=document.createElement("button");return t.type="button",t.textContent=r,t.addEventListener("click",e),t}function Ls(r,e,t){const n=document.createElement("button");n.type="button",n.className="option-tile";const i=document.createElement("strong");i.textContent=r;const s=document.createElement("span");return s.textContent=e,n.append(i,s),n.addEventListener("click",t),n}function su(r){return`${r.charAt(0).toUpperCase()}${r.slice(1)}`}function lo(r){const e=Math.max(0,Number(r)||0),t=Math.floor(e/60),n=e-t*60;return`${t}:${n.toFixed(2).padStart(5,"0")}`}function ru(r,e){return r.potatoFarm?"Press E for the farm":r.startsCircuit?"Press E to start a lap":r.projectGallery?"Press E for the projects":e.getZoneBlocks(r).length?"Press E to read more":""}function au(r){const e=document.createElement("a");return e.href=r.href,e.textContent=r.label,e.target="_blank",e.rel="noopener noreferrer",e}const Wr={name:"CopyShader",uniforms:{tDiffuse:{value:null},opacity:{value:1}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform float opacity;

		uniform sampler2D tDiffuse;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );
			gl_FragColor = opacity * texel;


		}`};class xs{constructor(){this.isPass=!0,this.enabled=!0,this.needsSwap=!0,this.clear=!1,this.renderToScreen=!1}setSize(){}render(){console.error("THREE.Pass: .render() must be implemented in derived pass.")}dispose(){}}const fM=new Qs(-1,1,1,-1,0,1);class pM extends xt{constructor(){super(),this.setAttribute("position",new st([-1,3,0,-1,-1,0,3,-1,0],3)),this.setAttribute("uv",new st([0,2,0,0,2,0],2))}}const mM=new pM;class $l{constructor(e){this._mesh=new lt(mM,e)}dispose(){this._mesh.geometry.dispose()}render(e){e.render(this._mesh,fM)}get material(){return this._mesh.material}set material(e){this._mesh.material=e}}class gM extends xs{constructor(e,t="tDiffuse"){super(),this.textureID=t,this.uniforms=null,this.material=null,e instanceof Rt?(this.uniforms=e.uniforms,this.material=e):e&&(this.uniforms=Zs.clone(e.uniforms),this.material=new Rt({name:e.name!==void 0?e.name:"unspecified",defines:Object.assign({},e.defines),uniforms:this.uniforms,vertexShader:e.vertexShader,fragmentShader:e.fragmentShader})),this._fsQuad=new $l(this.material)}render(e,t,n){this.uniforms[this.textureID]&&(this.uniforms[this.textureID].value=n.texture),this._fsQuad.material=this.material,this.renderToScreen?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this._fsQuad.render(e))}dispose(){this.material.dispose(),this._fsQuad.dispose()}}class ou extends xs{constructor(e,t){super(),this.scene=e,this.camera=t,this.clear=!0,this.needsSwap=!1,this.inverse=!1}render(e,t,n){const i=e.getContext(),s=e.state;s.buffers.color.setMask(!1),s.buffers.depth.setMask(!1),s.buffers.color.setLocked(!0),s.buffers.depth.setLocked(!0);let a,l;this.inverse?(a=0,l=1):(a=1,l=0),s.buffers.stencil.setTest(!0),s.buffers.stencil.setOp(i.REPLACE,i.REPLACE,i.REPLACE),s.buffers.stencil.setFunc(i.ALWAYS,a,4294967295),s.buffers.stencil.setClear(l),s.buffers.stencil.setLocked(!0),e.setRenderTarget(n),this.clear&&e.clear(),e.render(this.scene,this.camera),e.setRenderTarget(t),this.clear&&e.clear(),e.render(this.scene,this.camera),s.buffers.color.setLocked(!1),s.buffers.depth.setLocked(!1),s.buffers.color.setMask(!0),s.buffers.depth.setMask(!0),s.buffers.stencil.setLocked(!1),s.buffers.stencil.setFunc(i.EQUAL,1,4294967295),s.buffers.stencil.setOp(i.KEEP,i.KEEP,i.KEEP),s.buffers.stencil.setLocked(!0)}}class _M extends xs{constructor(){super(),this.needsSwap=!1}render(e){e.state.buffers.stencil.setLocked(!1),e.state.buffers.stencil.setTest(!1)}}class xM{constructor(e,t){if(this.renderer=e,this._pixelRatio=e.getPixelRatio(),t===void 0){const n=e.getSize(new Ee);this._width=n.width,this._height=n.height,t=new Kt(this._width*this._pixelRatio,this._height*this._pixelRatio,{type:$t}),t.texture.name="EffectComposer.rt1"}else this._width=t.width,this._height=t.height;this.renderTarget1=t,this.renderTarget2=t.clone(),this.renderTarget2.texture.name="EffectComposer.rt2",this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2,this.renderToScreen=!0,this.passes=[],this.copyPass=new gM(Wr),this.copyPass.material.blending=An,this.timer=new _p}swapBuffers(){const e=this.readBuffer;this.readBuffer=this.writeBuffer,this.writeBuffer=e}addPass(e){this.passes.push(e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}insertPass(e,t){this.passes.splice(t,0,e),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}removePass(e){const t=this.passes.indexOf(e);t!==-1&&this.passes.splice(t,1)}isLastEnabledPass(e){for(let t=e+1;t<this.passes.length;t++)if(this.passes[t].enabled)return!1;return!0}render(e){this.timer.update(),e===void 0&&(e=this.timer.getDelta());const t=this.renderer.getRenderTarget();let n=!1;for(let i=0,s=this.passes.length;i<s;i++){const a=this.passes[i];if(a.enabled!==!1){if(a.renderToScreen=this.renderToScreen&&this.isLastEnabledPass(i),a.render(this.renderer,this.writeBuffer,this.readBuffer,e,n),a.needsSwap){if(n){const l=this.renderer.getContext(),c=this.renderer.state.buffers.stencil;c.setFunc(l.NOTEQUAL,1,4294967295),this.copyPass.render(this.renderer,this.writeBuffer,this.readBuffer,e),c.setFunc(l.EQUAL,1,4294967295)}this.swapBuffers()}ou!==void 0&&(a instanceof ou?n=!0:a instanceof _M&&(n=!1))}}this.renderer.setRenderTarget(t)}reset(e){if(e===void 0){const t=this.renderer.getSize(new Ee);this._pixelRatio=this.renderer.getPixelRatio(),this._width=t.width,this._height=t.height,e=this.renderTarget1.clone(),e.setSize(this._width*this._pixelRatio,this._height*this._pixelRatio)}this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.renderTarget1=e,this.renderTarget2=e.clone(),this.writeBuffer=this.renderTarget1,this.readBuffer=this.renderTarget2}setSize(e,t){this._width=e,this._height=t;const n=this._width*this._pixelRatio,i=this._height*this._pixelRatio;this.renderTarget1.setSize(n,i),this.renderTarget2.setSize(n,i);for(let s=0;s<this.passes.length;s++)this.passes[s].setSize(n,i)}setPixelRatio(e){this._pixelRatio=e,this.setSize(this._width,this._height)}dispose(){this.renderTarget1.dispose(),this.renderTarget2.dispose(),this.copyPass.dispose()}}class vM extends xs{constructor(e,t,n=null,i=null,s=null){super(),this.scene=e,this.camera=t,this.overrideMaterial=n,this.clearColor=i,this.clearAlpha=s,this.clear=!0,this.clearDepth=!1,this.needsSwap=!1,this.isRenderPass=!0,this._oldClearColor=new le}render(e,t,n){const i=e.autoClear;e.autoClear=!1;let s,a;this.overrideMaterial!==null&&(a=this.scene.overrideMaterial,this.scene.overrideMaterial=this.overrideMaterial),this.clearColor!==null&&(e.getClearColor(this._oldClearColor),e.setClearColor(this.clearColor,e.getClearAlpha())),this.clearAlpha!==null&&(s=e.getClearAlpha(),e.setClearAlpha(this.clearAlpha)),this.clearDepth==!0&&e.clearDepth(),e.setRenderTarget(this.renderToScreen?null:n),this.clear===!0&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),e.render(this.scene,this.camera),this.clearColor!==null&&e.setClearColor(this._oldClearColor),this.clearAlpha!==null&&e.setClearAlpha(s),this.overrideMaterial!==null&&(this.scene.overrideMaterial=a),e.autoClear=i}}const yM={uniforms:{tDiffuse:{value:null},luminosityThreshold:{value:1},smoothWidth:{value:1},defaultColor:{value:new le(0)},defaultOpacity:{value:0}},vertexShader:`

		varying vec2 vUv;

		void main() {

			vUv = uv;

			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		uniform sampler2D tDiffuse;
		uniform vec3 defaultColor;
		uniform float defaultOpacity;
		uniform float luminosityThreshold;
		uniform float smoothWidth;

		varying vec2 vUv;

		void main() {

			vec4 texel = texture2D( tDiffuse, vUv );

			float v = luminance( texel.xyz );

			vec4 outputColor = vec4( defaultColor.rgb, defaultOpacity );

			float alpha = smoothstep( luminosityThreshold, luminosityThreshold + smoothWidth, v );

			gl_FragColor = mix( outputColor, texel, alpha );

		}`};class hs extends xs{constructor(e,t=1,n,i){super(),this.strength=t,this.radius=n,this.threshold=i,this.resolution=e!==void 0?new Ee(e.x,e.y):new Ee(256,256),this.clearColor=new le(0,0,0),this.needsSwap=!1,this.renderTargetsHorizontal=[],this.renderTargetsVertical=[],this.nMips=5;let s=Math.round(this.resolution.x/2),a=Math.round(this.resolution.y/2);this.renderTargetBright=new Kt(s,a,{type:$t}),this.renderTargetBright.texture.name="UnrealBloomPass.bright",this.renderTargetBright.texture.generateMipmaps=!1;for(let f=0;f<this.nMips;f++){const o=new Kt(s,a,{type:$t});o.texture.name="UnrealBloomPass.h"+f,o.texture.generateMipmaps=!1,this.renderTargetsHorizontal.push(o);const h=new Kt(s,a,{type:$t});h.texture.name="UnrealBloomPass.v"+f,h.texture.generateMipmaps=!1,this.renderTargetsVertical.push(h),s=Math.round(s/2),a=Math.round(a/2)}const l=yM;this.highPassUniforms=Zs.clone(l.uniforms),this.highPassUniforms.luminosityThreshold.value=i,this.highPassUniforms.smoothWidth.value=.01,this.materialHighPassFilter=new Rt({uniforms:this.highPassUniforms,vertexShader:l.vertexShader,fragmentShader:l.fragmentShader}),this.separableBlurMaterials=[];const c=[6,10,14,18,22];s=Math.round(this.resolution.x/2),a=Math.round(this.resolution.y/2);for(let f=0;f<this.nMips;f++)this.separableBlurMaterials.push(this._getSeparableBlurMaterial(c[f])),this.separableBlurMaterials[f].uniforms.invSize.value=new Ee(1/s,1/a),s=Math.round(s/2),a=Math.round(a/2);this.compositeMaterial=this._getCompositeMaterial(this.nMips),this.compositeMaterial.uniforms.blurTexture1.value=this.renderTargetsVertical[0].texture,this.compositeMaterial.uniforms.blurTexture2.value=this.renderTargetsVertical[1].texture,this.compositeMaterial.uniforms.blurTexture3.value=this.renderTargetsVertical[2].texture,this.compositeMaterial.uniforms.blurTexture4.value=this.renderTargetsVertical[3].texture,this.compositeMaterial.uniforms.blurTexture5.value=this.renderTargetsVertical[4].texture,this.compositeMaterial.uniforms.bloomStrength.value=t,this.compositeMaterial.uniforms.bloomRadius.value=.1;const u=[1,.8,.6,.4,.2];this.compositeMaterial.uniforms.bloomFactors.value=u,this.bloomTintColors=[new R(1,1,1),new R(1,1,1),new R(1,1,1),new R(1,1,1),new R(1,1,1)],this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,this.copyUniforms=Zs.clone(Wr.uniforms),this.blendMaterial=new Rt({uniforms:this.copyUniforms,vertexShader:Wr.vertexShader,fragmentShader:Wr.fragmentShader,premultipliedAlpha:!0,blending:Gs,depthTest:!1,depthWrite:!1,transparent:!0}),this._oldClearColor=new le,this._oldClearAlpha=1,this._basic=new Ke,this._fsQuad=new $l(null)}dispose(){for(let e=0;e<this.renderTargetsHorizontal.length;e++)this.renderTargetsHorizontal[e].dispose();for(let e=0;e<this.renderTargetsVertical.length;e++)this.renderTargetsVertical[e].dispose();this.renderTargetBright.dispose();for(let e=0;e<this.separableBlurMaterials.length;e++)this.separableBlurMaterials[e].dispose();this.compositeMaterial.dispose(),this.blendMaterial.dispose(),this._basic.dispose(),this._fsQuad.dispose()}setSize(e,t){let n=Math.round(e/2),i=Math.round(t/2);this.renderTargetBright.setSize(n,i);for(let s=0;s<this.nMips;s++)this.renderTargetsHorizontal[s].setSize(n,i),this.renderTargetsVertical[s].setSize(n,i),this.separableBlurMaterials[s].uniforms.invSize.value=new Ee(1/n,1/i),n=Math.round(n/2),i=Math.round(i/2)}render(e,t,n,i,s){e.getClearColor(this._oldClearColor),this._oldClearAlpha=e.getClearAlpha();const a=e.autoClear;e.autoClear=!1,e.setClearColor(this.clearColor,0),s&&e.state.buffers.stencil.setTest(!1),this.renderToScreen&&(this._fsQuad.material=this._basic,this._basic.map=n.texture,e.setRenderTarget(null),e.clear(),this._fsQuad.render(e)),this.highPassUniforms.tDiffuse.value=n.texture,this.highPassUniforms.luminosityThreshold.value=this.threshold,this._fsQuad.material=this.materialHighPassFilter,e.setRenderTarget(this.renderTargetBright),e.clear(),this._fsQuad.render(e);let l=this.renderTargetBright;for(let c=0;c<this.nMips;c++)this._fsQuad.material=this.separableBlurMaterials[c],this.separableBlurMaterials[c].uniforms.colorTexture.value=l.texture,this.separableBlurMaterials[c].uniforms.direction.value=hs.BlurDirectionX,e.setRenderTarget(this.renderTargetsHorizontal[c]),e.clear(),this._fsQuad.render(e),this.separableBlurMaterials[c].uniforms.colorTexture.value=this.renderTargetsHorizontal[c].texture,this.separableBlurMaterials[c].uniforms.direction.value=hs.BlurDirectionY,e.setRenderTarget(this.renderTargetsVertical[c]),e.clear(),this._fsQuad.render(e),l=this.renderTargetsVertical[c];this._fsQuad.material=this.compositeMaterial,this.compositeMaterial.uniforms.bloomStrength.value=this.strength,this.compositeMaterial.uniforms.bloomRadius.value=this.radius,this.compositeMaterial.uniforms.bloomTintColors.value=this.bloomTintColors,e.setRenderTarget(this.renderTargetsHorizontal[0]),e.clear(),this._fsQuad.render(e),this._fsQuad.material=this.blendMaterial,this.copyUniforms.tDiffuse.value=this.renderTargetsHorizontal[0].texture,s&&e.state.buffers.stencil.setTest(!0),this.renderToScreen?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(n),this._fsQuad.render(e)),e.setClearColor(this._oldClearColor,this._oldClearAlpha),e.autoClear=a}_getSeparableBlurMaterial(e){const t=[],n=e/3;for(let i=0;i<e;i++)t.push(.39894*Math.exp(-.5*i*i/(n*n))/n);return new Rt({defines:{KERNEL_RADIUS:e},uniforms:{colorTexture:{value:null},invSize:{value:new Ee(.5,.5)},direction:{value:new Ee(.5,.5)},gaussianCoefficients:{value:t}},vertexShader:`

				varying vec2 vUv;

				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}`,fragmentShader:`

				#include <common>

				varying vec2 vUv;

				uniform sampler2D colorTexture;
				uniform vec2 invSize;
				uniform vec2 direction;
				uniform float gaussianCoefficients[KERNEL_RADIUS];

				void main() {

					float weightSum = gaussianCoefficients[0];
					vec3 diffuseSum = texture2D( colorTexture, vUv ).rgb * weightSum;

					for ( int i = 1; i < KERNEL_RADIUS; i ++ ) {

						float x = float( i );
						float w = gaussianCoefficients[i];
						vec2 uvOffset = direction * invSize * x;
						vec3 sample1 = texture2D( colorTexture, vUv + uvOffset ).rgb;
						vec3 sample2 = texture2D( colorTexture, vUv - uvOffset ).rgb;
						diffuseSum += ( sample1 + sample2 ) * w;

					}

					gl_FragColor = vec4( diffuseSum, 1.0 );

				}`})}_getCompositeMaterial(e){return new Rt({defines:{NUM_MIPS:e},uniforms:{blurTexture1:{value:null},blurTexture2:{value:null},blurTexture3:{value:null},blurTexture4:{value:null},blurTexture5:{value:null},bloomStrength:{value:1},bloomFactors:{value:null},bloomTintColors:{value:null},bloomRadius:{value:0}},vertexShader:`

				varying vec2 vUv;

				void main() {

					vUv = uv;
					gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

				}`,fragmentShader:`

				varying vec2 vUv;

				uniform sampler2D blurTexture1;
				uniform sampler2D blurTexture2;
				uniform sampler2D blurTexture3;
				uniform sampler2D blurTexture4;
				uniform sampler2D blurTexture5;
				uniform float bloomStrength;
				uniform float bloomRadius;
				uniform float bloomFactors[NUM_MIPS];
				uniform vec3 bloomTintColors[NUM_MIPS];

				float lerpBloomFactor( const in float factor ) {

					float mirrorFactor = 1.2 - factor;
					return mix( factor, mirrorFactor, bloomRadius );

				}

				void main() {

					// 3.0 for backwards compatibility with previous alpha-based intensity
					vec3 bloom = 3.0 * bloomStrength * (
						lerpBloomFactor( bloomFactors[ 0 ] ) * bloomTintColors[ 0 ] * texture2D( blurTexture1, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 1 ] ) * bloomTintColors[ 1 ] * texture2D( blurTexture2, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 2 ] ) * bloomTintColors[ 2 ] * texture2D( blurTexture3, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 3 ] ) * bloomTintColors[ 3 ] * texture2D( blurTexture4, vUv ).rgb +
						lerpBloomFactor( bloomFactors[ 4 ] ) * bloomTintColors[ 4 ] * texture2D( blurTexture5, vUv ).rgb
					);

					float bloomAlpha = max( bloom.r, max( bloom.g, bloom.b ) );
					gl_FragColor = vec4( bloom, bloomAlpha );

				}`})}}hs.BlurDirectionX=new Ee(1,0);hs.BlurDirectionY=new Ee(0,1);const Nr={name:"OutputShader",uniforms:{tDiffuse:{value:null},toneMappingExposure:{value:1}},vertexShader:`
		precision highp float;

		uniform mat4 modelViewMatrix;
		uniform mat4 projectionMatrix;

		attribute vec3 position;
		attribute vec2 uv;

		varying vec2 vUv;

		void main() {

			vUv = uv;
			gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 );

		}`,fragmentShader:`

		precision highp float;

		uniform sampler2D tDiffuse;

		#include <tonemapping_pars_fragment>
		#include <colorspace_pars_fragment>

		varying vec2 vUv;

		void main() {

			gl_FragColor = texture2D( tDiffuse, vUv );

			// tone mapping

			#ifdef LINEAR_TONE_MAPPING

				gl_FragColor.rgb = LinearToneMapping( gl_FragColor.rgb );

			#elif defined( REINHARD_TONE_MAPPING )

				gl_FragColor.rgb = ReinhardToneMapping( gl_FragColor.rgb );

			#elif defined( CINEON_TONE_MAPPING )

				gl_FragColor.rgb = CineonToneMapping( gl_FragColor.rgb );

			#elif defined( ACES_FILMIC_TONE_MAPPING )

				gl_FragColor.rgb = ACESFilmicToneMapping( gl_FragColor.rgb );

			#elif defined( AGX_TONE_MAPPING )

				gl_FragColor.rgb = AgXToneMapping( gl_FragColor.rgb );

			#elif defined( NEUTRAL_TONE_MAPPING )

				gl_FragColor.rgb = NeutralToneMapping( gl_FragColor.rgb );

			#elif defined( CUSTOM_TONE_MAPPING )

				gl_FragColor.rgb = CustomToneMapping( gl_FragColor.rgb );

			#endif

			// color space

			#ifdef SRGB_TRANSFER

				gl_FragColor = sRGBTransferOETF( gl_FragColor );

			#endif

		}`};class MM extends xs{constructor(){super(),this.isOutputPass=!0,this.uniforms=Zs.clone(Nr.uniforms),this.material=new Pu({name:Nr.name,uniforms:this.uniforms,vertexShader:Nr.vertexShader,fragmentShader:Nr.fragmentShader}),this._fsQuad=new $l(this.material),this._outputColorSpace=null,this._toneMapping=null}render(e,t,n){this.uniforms.tDiffuse.value=n.texture,this.uniforms.toneMappingExposure.value=e.toneMappingExposure,(this._outputColorSpace!==e.outputColorSpace||this._toneMapping!==e.toneMapping)&&(this._outputColorSpace=e.outputColorSpace,this._toneMapping=e.toneMapping,this.material.defines={},We.getTransfer(this._outputColorSpace)===Je&&(this.material.defines.SRGB_TRANSFER=""),this._toneMapping===fl?this.material.defines.LINEAR_TONE_MAPPING="":this._toneMapping===pl?this.material.defines.REINHARD_TONE_MAPPING="":this._toneMapping===ml?this.material.defines.CINEON_TONE_MAPPING="":this._toneMapping===Qr?this.material.defines.ACES_FILMIC_TONE_MAPPING="":this._toneMapping===_l?this.material.defines.AGX_TONE_MAPPING="":this._toneMapping===xl?this.material.defines.NEUTRAL_TONE_MAPPING="":this._toneMapping===gl&&(this.material.defines.CUSTOM_TONE_MAPPING=""),this.material.needsUpdate=!0),this.renderToScreen===!0?(e.setRenderTarget(null),this._fsQuad.render(e)):(e.setRenderTarget(t),this.clear&&e.clear(e.autoClearColor,e.autoClearDepth,e.autoClearStencil),this._fsQuad.render(e))}dispose(){this.material.dispose(),this._fsQuad.dispose()}}const Qu={low:{pixelRatio:1,minPixelRatio:.45,maxRenderPixels:11e5,shadows:!1,post:!1,bloom:.04},medium:{pixelRatio:1.15,minPixelRatio:.5,maxRenderPixels:172e4,shadows:!0,post:!0,bloom:.34},high:{pixelRatio:1.2,minPixelRatio:.5,maxRenderPixels:19e5,shadows:!0,post:!0,bloom:.42}},Fr=Qu.medium;class SM{constructor({canvas:e,scene:t,camera:n}){this.canvas=e,this.scene=t,this.camera=n,this.renderer=new Mx({canvas:e,antialias:!0,powerPreference:"high-performance",preserveDrawingBuffer:!1}),this.composer=null,this.bloom=null,this.postprocessingEnabled=!1,this.qualityProfile=Fr,this.maxRenderPixels=Fr.maxRenderPixels}setup(){this.applyPixelRatio(),this.renderer.setSize(window.innerWidth,window.innerHeight,!1),this.renderer.shadowMap.enabled=!1,this.renderer.shadowMap.type=Os,this.renderer.outputColorSpace=Et,this.renderer.toneMapping=Qr,this.renderer.toneMappingExposure=1.04}setQuality(e){const t=Qu[e]||Fr;this.qualityProfile=t,this.maxRenderPixels=t.maxRenderPixels,this.applyPixelRatio(),this.renderer.shadowMap.enabled=t.shadows,this.postprocessingEnabled=t.post,t.post&&this.ensureComposer(),this.bloom&&(this.bloom.strength=t.bloom,e==="low"?this.bloom.radius=.32:e==="high"?this.bloom.radius=.52:this.bloom.radius=.4)}render(){this.postprocessingEnabled&&this.ensureComposer()?this.composer.render():this.renderer.render(this.scene,this.camera)}ensureComposer(){return this.composer&&this.bloom?this.composer:(this.composer=new xM(this.renderer),this.composer.addPass(new vM(this.scene,this.camera)),this.bloom=new hs(new Ee(window.innerWidth,window.innerHeight),.34,.58,1),this.composer.addPass(this.bloom),this.composer.addPass(new MM),this.resize(),this.composer)}resize(){const e=this.applyPixelRatio();this.renderer.setSize(window.innerWidth,window.innerHeight,!1),this.composer?.setPixelRatio?.(e),this.composer?.setSize(window.innerWidth,window.innerHeight),this.bloom?.resolution.set(window.innerWidth,window.innerHeight)}applyPixelRatio(){const e=this.getBoundedPixelRatio();return this.renderer.setPixelRatio(e),e}getBoundedPixelRatio(){const e=this.qualityProfile||Fr,t=Math.max(1,window.innerWidth||this.canvas.clientWidth||1),n=Math.max(1,window.innerHeight||this.canvas.clientHeight||1),i=Math.sqrt(e.maxRenderPixels/(t*n));return Math.min(window.devicePixelRatio||1,e.pixelRatio,Math.max(e.minPixelRatio,i))}}const bM={actions:{forward:!1,backward:!1,left:!1,right:!1,boost:!1,handbrake:!1,brake:!0,jump:!1},joystick:{x:0,y:0},consume:()=>!1};class wM{constructor(e){this.RAPIER=e,this.canvas=document.getElementById("play-canvas"),this.scene=new wf,this.camera=new Ht(58,window.innerWidth/window.innerHeight,.1,900),this.rendererSystem=new SM({canvas:this.canvas,scene:this.scene,camera:this.camera}),this.renderer=this.rendererSystem.renderer,this.ticker=new Sx,this.started=!1,this.activeZone=null,this.content=null,this.debugReadout=null,this.debugEnabled=!1,this.debugFrame=0,this.debugColliderOverlay=null,this.lastAudioZoneId=null}async init(){this.content=await Wl.load(),this.setupRenderer(),this.setupScene(),this.input=new Ex(this.canvas),this.audio=new Rx,this.achievements=new Dx,this.physics=new zx(this.RAPIER);const[e,t]=await Promise.all([oy(),uy()]);this.environmentAssets=e,this.world=new cM({scene:this.scene,physics:this.physics,environmentAssets:e,islandModel:t}),this.world.onQualityChange=n=>this.rendererSystem.setQuality(n),this.rendererSystem.setQuality(this.world.landscapeQuality),this.vehicle=new qv({scene:this.scene,physics:this.physics,achievements:this.achievements,audio:this.audio,world:this.world}),await this.vehicle.ready,this.cameraRig=new ry(this.camera,this.vehicle,this.input,this.physics),this.analytics=new Fx,this.ui=new uM({game:this,achievements:this.achievements,audio:this.audio}),this.analytics.init().then(()=>this.world.potatoFarm.showShared(this.analytics.potatoCount)).catch(()=>{}),this.setupEvents(),this.setupDebug(),this.ui.markLoaded(),this.renderer.setAnimationLoop(n=>this.loop(n))}setupRenderer(){this.rendererSystem.setup()}setupScene(){this.camera.position.set(0,9,-18),this.eveningLight=new Ov(this.scene)}setupEvents(){window.addEventListener("resize",()=>this.resize()),window.addEventListener("keydown",e=>{this.started||e.repeat||e.metaKey||e.ctrlKey||e.altKey||e.key==="Tab"||EM(e.target)||this.startDriving()}),this.ui.refs.titleScreen.addEventListener("pointerdown",e=>{this.started||AM(e.target)||this.startDriving()}),document.addEventListener("visibilitychange",()=>{document.hidden?this.audio?.context?.suspend?.():this.audio?.resume()})}setupDebug(){this.debugReadout=document.getElementById("debug-readout");const e=new URLSearchParams(window.location.search);this.debugEnabled=e.has("debugDrive")||localStorage.getItem("portfolio-drive-debug")==="1",document.body.classList.toggle("debug-drive",this.debugEnabled),this.debugReadout&&this.debugEnabled&&(this.debugReadout.hidden=!1),window.__portfolioDrive={game:this,test:new bx(this),sampleCanvas:()=>{this.rendererSystem.render();const t=this.renderer.getContext(),n=Math.max(1,Math.min(16,this.renderer.domElement.width)),i=Math.max(1,Math.min(16,this.renderer.domElement.height)),s=new Uint8Array(n*i*4);return t.readPixels(0,0,n,i,t.RGBA,t.UNSIGNED_BYTE,s),Array.from(s).reduce((a,l)=>a+l,0)},ready:()=>!!(this.world&&this.vehicle&&this.renderer),start:()=>this.startDriving(),respawn:t=>this.respawn(t),summonPotato:()=>this.summonPotato(),nearest:()=>this.activeZone?.name||null,colliders:()=>this.physics.getColliderDebugData(),showColliders:()=>this.createColliderDebugOverlay(),debug:(t=!0)=>{this.debugEnabled=!!t,localStorage.setItem("portfolio-drive-debug",this.debugEnabled?"1":"0"),document.body.classList.toggle("debug-drive",this.debugEnabled),this.debugReadout&&(this.debugReadout.hidden=!this.debugEnabled)}},e.has("debugColliders")&&this.createColliderDebugOverlay()}startDriving(){this.started||(this.started=!0,this.audio.resume(),this.ui.hideTitle(),this.ui.notify("Drive started"))}loop(e){this.ticker.tick(e);const t=this.ticker.delta,n=this.ticker.elapsed;this.input.update(),this.handleGlobalInput();const i=this.vehicle.position,s=this.world.nearestZone(i);this.activeZone=s?.zone||null,this.updateZoneStinger(this.activeZone),this.vehicle.setSurface(this.world.getSurfaceInfo(i)),this.ui.closePanelAwayFrom(this.activeZone);const a=this.started&&!this.ui.isBlocking();this.physics.step(t,c=>{this.vehicle.update(a?this.input:bM,c)}),this.vehicle.postPhysics(this.physics.sinceStep),a||this.vehicle.idleDampen(),this.world.update(t,n,this.vehicle.position,this.vehicle),this.eveningLight.follow(this.vehicle.position),this.cameraRig.update(t),this.audio.update(this.vehicle.speed,this.vehicle.controller?.driveState);const l=this.world.updateCircuit(this.vehicle.position,n);l?.finished?(this.achievements.unlock("circuit_finish"),this.audio.sweep?.(240,1240,.36,.05),this.ui.notify(`Circuit finished: ${TM(l.lap)}`)):l?.checkpoint&&(this.audio.click(700),this.ui.notify(`Checkpoint ${l.checkpoint}`)),this.ui.update({speed:this.vehicle.speed,activeZone:this.activeZone,circuit:this.world.circuit}),this.updateDebugReadout(t),this.rendererSystem.render(),this.input.clearTransient()}handleGlobalInput(){if(!this.started&&this.hasStartIntent()){this.startDriving();return}this.input.consume("menu")&&this.ui.toggleMenu(),this.input.consume("map")&&this.ui.toggleMap(),this.input.consume("potato")&&!this.ui.isPanelOpen()&&this.summonPotato(),this.input.consume("interact")&&this.activeZone&&!this.ui.isPanelOpen()&&this.ui.hasMore(this.activeZone)&&this.ui.openZone(this.activeZone)}hasStartIntent(){return this.input.consume("interact")||this.input.consume("jump")||this.input.actions.forward||this.input.actions.backward||this.input.actions.left||this.input.actions.right||this.input.actions.boost||this.input.actions.brake||this.input.actions.handbrake}recordZoneVisit(e){this.analytics?.recordZone(e?.id)}async summonPotato(){const e=this.world.zones.find(s=>s.id==="potato");if(!e)return;const t=this.vehicle.position;if(!(Math.hypot(t.x-e.position.x,t.z-e.position.z)<=e.radius+6)){this.ui?.notify?.("Drive to the Potato Farm to summon one");return}this.achievements.unlock("potato_summon"),this.audio.click(190),this.world.potatoFarm.pop();const i=await this.analytics.recordPotatoSummon();Number.isFinite(i)&&this.world.potatoFarm.showShared(i)}updateZoneStinger(e){!this.started||!e||this.ui?.isPanelOpen?.()||e.id!==this.lastAudioZoneId&&(this.lastAudioZoneId=e.id,this.audio?.zoneStinger?.(e))}updateDebugReadout(e){if(!this.debugEnabled||!this.debugReadout||(this.debugFrame=(this.debugFrame+1)%8,this.debugFrame!==0))return;const t=this.vehicle.controller?.driveState||{},n=this.renderer.info;this.debugReadout.textContent=[`fps ${Math.round(1/Math.max(e,.001))}`,`speed ${Math.round(this.vehicle.speed)} km/h`,`wheels ${this.vehicle.controller?.groundedWheels??0}`,`slip ${Number(t.slip||0).toFixed(2)}`,`surface ${this.world.surfaceState?.label||"land"}`,`zone ${this.activeZone?.id||"none"}`,`colliders ${this.physics.getColliderDebugData().length}`,`calls ${n.render.calls}`,`tris ${n.render.triangles}`].join(" | ")}createColliderDebugOverlay(){if(this.debugColliderOverlay)return this.debugColliderOverlay.visible=!0,this.debugColliderOverlay;const e=new Ft;e.name="DEBUG_ColliderOverlay";const t={box:new Ke({color:16761706,wireframe:!0,transparent:!0,opacity:.42,depthTest:!1}),cylinder:new Ke({color:10276863,wireframe:!0,transparent:!0,opacity:.42,depthTest:!1}),ball:new Ke({color:16739725,wireframe:!0,transparent:!0,opacity:.42,depthTest:!1}),trimesh:new Ke({color:8191922,wireframe:!0,transparent:!0,opacity:.32,depthTest:!1}),sensor:new Ke({color:11968767,wireframe:!0,transparent:!0,opacity:.38,depthTest:!1})};for(const n of this.physics.getColliderDebugData()){const i=n.sensor?t.sensor:t[n.type]||t.box;let s=null;if(n.type==="box"?s=new Cn(n.size[0],n.size[1],n.size[2]):n.type==="cylinder"?s=new ds(n.radius,n.radius,n.halfHeight*2,16,1):n.type==="ball"?s=new rs(n.radius,16,10):n.type==="trimesh"&&(s=new xt,s.setAttribute("position",new mt(n.vertices,3)),s.setIndex(new mt(n.indices,1)),s.computeBoundingSphere()),!s)continue;const a=new lt(s,i);a.name=`DEBUG_Collider_${n.name||n.type}`,a.position.set(n.position[0],n.position[1],n.position[2]),n.rotation&&a.rotation.set(n.rotation[0],n.rotation[1],n.rotation[2]),a.renderOrder=999,e.add(a)}return this.debugColliderOverlay=e,this.scene.add(e),e}getZoneBlocks(e){return e.lines?e.lines.length?[{heading:null,lines:e.lines}]:[]:this.content.blocksFor(e.id)}respawn(e="landing"){const t=this.world.getRespawnPose(e);this.vehicle.respawn(t.position,t.heading),this.audio.click(420)}startCircuit(){this.world.startCircuit(this.ticker.elapsed),this.achievements.unlock("circuit_gate"),this.audio.sweep?.(160,820,.24,.04),this.ui.notify("Circuit started")}resize(){this.camera.aspect=window.innerWidth/window.innerHeight,this.camera.updateProjectionMatrix(),this.rendererSystem.resize()}}function TM(r){const e=Math.floor(r/60),t=r-e*60;return`${e}:${t.toFixed(2).padStart(5,"0")}`}function EM(r){return!!r?.closest?.('input, textarea, select, [contenteditable="true"]')}function AM(r){return!!r?.closest?.('a, button, input, textarea, select, [contenteditable="true"]')}async function RM(){const r=await ld(()=>import("./rapier.es.js"),[],import.meta.url),e=console.warn;console.warn=(...n)=>{String(n[0]).includes("using deprecated parameters for the initialization function")||e(...n)};try{await r.init({})}finally{console.warn=e}await new wM(r).init()}RM().catch(r=>{console.error("Portfolio Drive failed to boot:",r);const e=document.getElementById("loading");e&&(e.innerHTML='<span class="boot-error">World failed to load. Refresh or try again in a moment.</span>')});
