/**
 * Homepage entry point.
 *
 * The reusable image editor lives in src/editor-core.ts and is mounted here
 * with the same shared markup; this module adds the homepage-specific
 * membership, Google authentication, account-security and Razorpay checkout
 * features on top. Dedicated pages (starting with /transparent-background/)
 * mount the same editor without this module.
 */
import {initEditor} from './editor-core.ts';
import {errorDetails} from './processing-diagnostics.ts';
import {renderMembership} from './membership.ts';
import {watchGoogleAuth,signInWithGoogle,signOutGoogle,getGoogleAuthToken} from './firebase-auth.ts';
import {initAccountSecurity} from './security-report.ts';
import type { Entitlement } from './membership.ts';
import type { GoogleUser } from './firebase-auth.ts';

initEditor();

type HomeElements = {
 'google-signin': HTMLButtonElement;
 'google-signout': HTMLButtonElement;
 'account-control': HTMLElement;
 'auth-status': HTMLElement;
 'razorpay-checkout': HTMLButtonElement;
 'payment-status': HTMLElement;
 'payment-test-note': HTMLElement;
};
type Order = { key_id: string; order_id: string; amount: number; currency: string };
type PaymentProof = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type PaymentResponses = {
 createOrder: Order;
 entitlement: { entitlement: Entitlement | null };
 verifyPayment: { entitlement: Entitlement | null };
};

declare global {
 interface Window {
  Razorpay?: new (options: {
   key: string; order_id: string; amount: number; currency: string;
   name: string; description: string; modal: { ondismiss(): void };
   handler(result: PaymentProof): void;
  }) => { open(): void; on(event: 'payment.failed', callback: () => void): void };
 }
}

function $<Id extends keyof HomeElements>(id: Id): HomeElements[Id] {
 return document.getElementById(id) as HomeElements[Id];
}

const signInButton=$('google-signin'),accountControl=$('account-control'),authStatus=$('auth-status');
const accountSecurity=initAccountSecurity(document);
let refreshPaymentEntitlement: () => void = ()=>{},currentUser: GoogleUser | null = null,authRevision=0;
function googleAuthMessage(failure: unknown){const error=errorDetails(failure);switch(error?.code){case'auth/unauthorized-domain':return'This site is not yet enabled for Google sign-in.';case'auth/operation-not-allowed':return'Google sign-in is disabled in Firebase settings.';case'auth/popup-blocked':return'Your browser blocked the sign-in window. Allow pop-ups for this site and try again.';case'auth/popup-closed-by-user':return'Sign-in was cancelled.';case'auth/network-request-failed':return'Google sign-in could not connect. Check your connection and try again.';default:return'Google sign-in failed ('+(error?.code||error?.name||'unknown error')+'). Refresh the page and try again.';}}
signInButton.disabled=true;
watchGoogleAuth(user=>{currentUser=user;authRevision++;renderMembership(document,user,null,paymentMode);signInButton.hidden=Boolean(user);accountControl.hidden=!user;authStatus.textContent=user?'Google account connected. Photo processing still happens on this device.':'';accountSecurity?.handleUser(user);if(user)refreshPaymentEntitlement();},error=>{authStatus.textContent=googleAuthMessage(error);}).then(()=>{signInButton.disabled=false;}).catch(()=>{});
signInButton.onclick=async()=>{signInButton.disabled=true;authStatus.textContent='Opening Google sign-in…';try{await signInWithGoogle();}catch(error){authStatus.textContent=googleAuthMessage(error);}finally{signInButton.disabled=false;}};
$('google-signout').onclick=async()=>{try{await signOutGoogle();authStatus.textContent='Signed out.';}catch{authStatus.textContent='Could not sign out. Please try again.';}};


const checkoutButton=$('razorpay-checkout'),paymentStatus=$('payment-status'),paymentTestNote=$('payment-test-note');
const paymentApiBase=import.meta.env.VITE_PAYMENT_API_BASE_URL;
const paymentMode=import.meta.env.VITE_PAYMENT_MODE==='live'?'live':'test';
if(paymentApiBase){checkoutButton.hidden=false;paymentTestNote.hidden=paymentMode==='live';checkoutButton.textContent=paymentMode==='live'?'Pay ₹90 with Razorpay':'Try ₹90 sandbox checkout';}
function loadRazorpay(){
 if(window.Razorpay)return Promise.resolve();
 return new Promise<void>((resolve,reject)=>{const script=document.createElement('script');script.src='https://checkout.razorpay.com/v1/checkout.js';script.onload=()=>resolve();script.onerror=()=>reject(Error('Checkout could not load.'));document.head.append(script);});
}
async function paymentRequest<Endpoint extends keyof PaymentResponses>(endpoint: Endpoint, body: object | null, token: string, method = 'POST'): Promise<PaymentResponses[Endpoint]> {
 const response=await fetch(`${paymentApiBase.replace(/\/$/,'')}/api/${endpoint}`,{method,headers:{...(token?{authorization:`Bearer ${token}`}:{ }),'content-type':'application/json'},...(method==='POST'?{body:JSON.stringify(body||{})}:{})});
 const result=await response.json().catch(()=>({}));
 if(!response.ok)throw Error(result.error||'Checkout could not continue.');
 return result as PaymentResponses[Endpoint];
}
refreshPaymentEntitlement=async()=>{
 if(!paymentApiBase||!currentUser)return;
 const revision=authRevision,user=currentUser;
 try{const token=await getGoogleAuthToken();const {entitlement}=await paymentRequest('entitlement',null,token,'GET');if(revision===authRevision)renderMembership(document,user,entitlement,paymentMode);}
 catch{if(revision===authRevision)paymentStatus.textContent='Could not check membership. Your saved access is unchanged. Refresh to retry.';}
};
window.addEventListener('focus',()=>refreshPaymentEntitlement());
checkoutButton.onclick=async()=>{
 checkoutButton.disabled=true;paymentStatus.textContent=paymentMode==='live'?'Opening secure checkout…':'Opening ₹90 sandbox checkout…';
 try{
  const revision=authRevision;const token=await getGoogleAuthToken();await loadRazorpay();
  const order=await paymentRequest('createOrder',{plan:'plus-monthly'},token);if(revision!==authRevision)throw Error('Your account changed. Please start checkout again.');
  const checkout=new window.Razorpay!({key:order.key_id,order_id:order.order_id,amount:order.amount,currency:order.currency,name:'Clearcutt Remove BG',description:'Clearcutt Plus · 30-day access · renew manually',modal:{ondismiss:()=>{paymentStatus.textContent="Checkout closed. If payment went through, we'll confirm it before activating access.";}},handler:async result=>{
   paymentStatus.textContent='Verifying payment securely…';
   try{const verified=await paymentRequest('verifyPayment',result,await getGoogleAuthToken());if(revision===authRevision)renderMembership(document,currentUser,verified.entitlement,paymentMode);}
   catch{if(revision===authRevision)paymentStatus.textContent='We could not verify this payment yet. Do not pay again; check your Razorpay payment status and contact support if it was charged.';}
  }});
  checkout.on('payment.failed',()=>{paymentStatus.textContent='Payment failed. No plan was activated; you can retry.';});checkout.open();
 }catch(error){paymentStatus.textContent=(error instanceof Error && error.message) || 'Checkout could not continue. Please try again.';}
 finally{checkoutButton.disabled=false;}
};
