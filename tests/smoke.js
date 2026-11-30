const fs=require('fs'),vm=require('vm');
const el={addEventListener(){},set innerHTML(v){this.h=v},get innerHTML(){return this.h},open:false,showModal(){},close(){}};
const ctx={document:{querySelector:()=>el,addEventListener(){}},localStorage:{getItem:()=>null,setItem(){},removeItem(){}},navigator:{},alert:console.log,scrollTo(){},console};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync('app.js','utf8')+`
;globalThis.T={split,calc,cycle,forms,S:()=>S,commit,box,V,act,addExpense,num,brl};`,ctx);
const T=ctx.T,fd=o=>({get:k=>o[k]??null});
console.log('split 6100 PJ',JSON.stringify(T.split(6100,'Salário PJ')));
console.log('split 1000 Freela',JSON.stringify(T.split(1000,'Freela')));
T.forms.inc(fd({amt:'6.100,00',o:'Salário PJ',mei:'on'}));
let k=T.calc();console.log('cycle',k.c.s,k.c.e,'alloc',k.alloc,'wk',k.wk,'avail',k.avail);
T.forms.exp(fd({q:'45 mercado',b:'free',p:'pix'}));console.log('after 45:',T.calc().avail);
T.forms.exp(fd({q:'5000 tv',b:'free',p:'card'}));console.log('warned (nothing committed):',T.S().expenses.length);
T.forms.exp(fd({q:'30 padaria',b:'bills',p:'card'}));console.log('card box',T.box('card').bal,'bills',T.box('bills').bal);
console.log(T.V.home().length>500,T.V.boxes().length>200,T.V.hist().length>100,T.V.set().length>100);
console.log('num',T.num('1.234,5'),T.num('45.5'),T.num('abc'));
