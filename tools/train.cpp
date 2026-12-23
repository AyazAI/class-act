// Finds the cards by trying small changes and keeping the ones that help (simulated annealing).
// Run by train_all.py: anneal people-per-table M-row seconds seed out.txt kind1 kind2 kind3 kind4
#include <bits/stdc++.h>
using namespace std; typedef int8_t b;
#define EN(n,d) (getenv(n)?atoi(getenv(n)):d)
const int NT0=4000,NV=1500; int NT=EN("NT",1000),FE=EN("FE",4),FM=EN("FM",5),FO=EN("FO",6); // per class: first 3500 train... next 1500 val; rest test
double NZ=getenv("NZ")?atof(getenv("NZ")):.02;
int K,E,M; vector<vector<b>> px; vector<b> Y; 
struct Net{ int8_t e[20][9],et[20]; int8_t m[8][20],mt[8]; int8_t o[4][8],os[4]; };
typedef vector<b> V;
static void ax(b*__restrict a,const b*__restrict p,b w,int n){for(int s=0;s<n;s++)a[s]+=w*p[s];}
static void th(b*__restrict o,const b*__restrict a,const b*__restrict f,b t,int n){for(int s=0;s<n;s++)o[s]=(a[s]>=t)^f[s];}
static void mar(b*__restrict m,const b*__restrict a,const b*__restrict p,const b*__restrict q,const b*__restrict r,int n){for(int s=0;s<n;s++){b x=p[s]>q[s]?p[s]:q[s];x=x>r[s]?x:r[s];m[s]=a[s]-x;}} mt19937_64 R;
int ri(int n){return R()%n;} double rf(){return (R()>>11)*0x1p-53;}
struct Ev{ V e[20],m[8],o[4]; };
vector<V> fe,fm; int NN; 
int cell(int q,int c){int r=c/3,k=c%3;return (r+(q/2)*3)*6+k+(q%2)*3;}
void cE(const Net&n,int i,V&out){V a(NN,0);for(int c=0;c<9;c++)if(n.e[i][c]){auto&p=px[cell(i/K,c)];b w=n.e[i][c];ax(a.data(),p.data(),w,NN);}b t=n.et[i];auto&f=fe[i];th(out.data(),a.data(),f.data(),t,NN);}
void cM(const Net&n,int j,const Ev&v,V&out){V a(NN,0);for(int i=0;i<E;i++)if(n.m[j][i]){auto&p=v.e[i];b w=n.m[j][i];ax(a.data(),p.data(),w,NN);}b t=n.mt[j];auto&f=fm[j];th(out.data(),a.data(),f.data(),t,NN);}
void cO(const Net&n,int k,const Ev&v,V&out){fill(out.begin(),out.end(),n.os[k]);for(int j=0;j<M;j++)if(n.o[k][j]){auto&p=v.m[j];b w=n.o[k][j];ax(out.data(),p.data(),w,NN);}}
double LUT[64];
double loss(const Ev&v,double*acc=0){static V mg;mg.resize(NN);const b*o0=v.o[0].data(),*o1=v.o[1].data(),*o2=v.o[2].data(),*o3=v.o[3].data();
 int per=NN/4;const b*o[4]={o0,o1,o2,o3};
 for(int y=0;y<4;y++){const b*a=o[y],*p=o[(y+1)%4],*q=o[(y+2)%4],*r=o[(y+3)%4];mar(mg.data()+y*per,a+y*per,p+y*per,q+y*per,r+y*per,per);}
 int h[256]={0};for(int s=0;s<NN;s++)h[(uint8_t)(mg[s]+32)]++;double L=0,A=0;for(int i=0;i<64;i++){L+=h[i]*LUT[i];if(i>32)A+=h[i];}if(acc)*acc=A/NN;return L/NN;}
void full(const Net&n,Ev&v){for(int i=0;i<E;i++){v.e[i].resize(NN);cE(n,i,v.e[i]);}for(int j=0;j<M;j++){v.m[j].resize(NN);cM(n,j,v,v.m[j]);}for(int k=0;k<4;k++){v.o[k].resize(NN);cO(n,k,v,v.o[k]);}}
void noise(double p){fe.assign(20,V(NN,0));fm.assign(8,V(NN,0));if(p>0)for(auto*F:{&fe,&fm})for(auto&f:*F)for(auto&x:f)x=rf()<p;}
void load(char**cl,int from,int per){NN=per*4;px.assign(36,V(NN));for(int y=0;y<4;y++){ifstream f(string("bin/")+cl[y]+".bin",ios::binary);vector<b> d((istreambuf_iterator<char>(f)),{});for(int s=0;s<per;s++)for(int c=0;c<36;c++)px[c][y*per+s]=d[(from+s)*36+c];}}
// Nobody should get a boring card: a hand that (almost) never moves, or that no one watches, costs extra.
double boring(const Net&n,const Ev&v){int d=0;auto rate=[&](const V&a){int c=0;const b*__restrict q=a.data();for(int s=0;s<NN;s++)c+=q[s];return double(c)/NN;};
 auto dull=[](double r){return r<.06||r>.94;};
 for(int i=0;i<E;i++){bool seen=0;for(int j=0;j<M;j++)seen|=n.m[j][i]!=0;d+=!seen;d+=dull(rate(v.e[i]));}
 for(int j=0;j<M;j++){bool seen=0;for(int k=0;k<4;k++)seen|=n.o[k][j]!=0;d+=!seen;d+=dull(rate(v.m[j]));}return .006*d;}
int mut(int8_t*w,int n,int mx){int nz=0;for(int i=0;i<n;i++)nz+=w[i]!=0;int i=ri(n);if(w[i]){int r=ri(3);if(r==0)w[i]=-w[i];else if(r==1&&nz>2)w[i]=0;else{int j=ri(n);swap(w[i],w[j]);}}else{if(nz>=mx){int j;do j=ri(n);while(!w[j]);w[j]=0;}w[i]=ri(2)?1:-1;}return i;}
int main(int c,char**a){K=atoi(a[1]);E=4*K;M=atoi(a[2]);double T=atof(a[3]);R.seed(atoi(a[4]));char**cl=a+6;
 for(int i=0;i<64;i++)LUT[i]=log1p(exp(-1.1*(i-32)+.4));
 load(cl,0,NT);noise(NZ);Net n{};
 for(int i=0;i<E;i++){for(int q=0;q<3;q++)n.e[i][ri(9)]=ri(3)?1:-1;n.et[i]=1+ri(2);}
 for(int j=0;j<M;j++){for(int q=0;q<4;q++)n.m[j][ri(E)]=ri(2)?1:-1;n.mt[j]=1;}
 for(int k=0;k<4;k++)for(int j=0;j<M;j++)n.o[k][j]=ri(3)-1;
 Ev v;full(n,v);double L=loss(v)+boring(n,v);auto t0=chrono::steady_clock::now();long it=0;double T0=getenv("T0")?atof(getenv("T0")):.004,T1=.00003,tp=T0;Ev w=v;
 for(;;it++){if(it%256==0){double u=chrono::duration<double>(chrono::steady_clock::now()-t0).count()/T;if(u>1)break;tp=T0*pow(T1/T0,u);if(it%16384==0){noise(NZ);full(n,v);L=loss(v)+boring(n,v);}}
  Net p=n;int r=ri(100);int ei=-1,mi=-1,oi=-1;
  if(r<45){ei=ri(E);if(ri(4)==0)p.et[ei]+=ri(2)?1:-1;else{mut(p.e[ei],9,FE);if(ri(3)==0)p.et[ei]+=ri(2)?1:-1;}if(p.et[ei]<1||p.et[ei]>3)continue;}
  else if(r<80){mi=ri(M);if(ri(4)==0)p.mt[mi]+=ri(2)?1:-1;else{mut(p.m[mi],E,FM);if(ri(3)==0)p.mt[mi]+=ri(2)?1:-1;}if(p.mt[mi]<1||p.mt[mi]>3)continue;}
  else{oi=ri(4);if(ri(4)==0){p.os[oi]+=ri(2)?1:-1;if(p.os[oi]<0||p.os[oi]>4)continue;}else mut(p.o[oi],M,FO);}
  // dirty eval
  bool dm[8]={},dO[4]={};static V ts;
  if(ei>=0){w.e[ei].swap(v.e[ei]);v.e[ei].resize(NN);cE(p,ei,v.e[ei]);for(int j=0;j<M;j++)dm[j]=p.m[j][ei];}
  if(mi>=0)dm[mi]=1;for(int j=0;j<M;j++)if(dm[j]){w.m[j].swap(v.m[j]);v.m[j].resize(NN);cM(p,j,v,v.m[j]);for(int k=0;k<4;k++)if(p.o[k][j])dO[k]=1;}
  if(oi>=0)dO[oi]=1;for(int k=0;k<4;k++)if(dO[k]){w.o[k].swap(v.o[k]);v.o[k].resize(NN);cO(p,k,v,v.o[k]);}
  double l=loss(v)+boring(p,v);if(l<=L||rf()<exp((L-l)/tp)){n=p;L=l;}
  else{if(ei>=0)w.e[ei].swap(v.e[ei]);for(int j=0;j<M;j++)if(dm[j])w.m[j].swap(v.m[j]);for(int k=0;k<4;k++)if(dO[k])w.o[k].swap(v.o[k]);}
 }
 double A,B,D;load(cl,NT0,NV);noise(0);full(n,v);loss(v,&A);noise(.05);full(n,v);loss(v,&B);
 ofstream f(a[5]);for(int i=0;i<E;i++){for(int c=0;c<9;c++)f<<int(n.e[i][c])<<' ';f<<int(n.et[i])<<'\n';}for(int j=0;j<M;j++){for(int i=0;i<E;i++)f<<int(n.m[j][i])<<' ';f<<int(n.mt[j])<<'\n';}for(int k=0;k<4;k++){for(int j=0;j<M;j++)f<<int(n.o[k][j])<<' ';f<<int(n.os[k])<<'\n';}
 printf("dull=%.0f ",boring(n,v)/.006);printf("%s %s seed%s it=%ld L=%.4f val=%.4f noisy5=%.4f :",a[1],a[2],a[4],it,L,A,B);for(int y=0;y<4;y++)printf(" %s",cl[y]);puts("");}
