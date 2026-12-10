"""Optional workstation-only FP64 batch calculations. No driver or library is installed.

Only known-normal, moderate-tail intervals use this accelerator. Caller retains
the scalar reference for unsupported rows, Student t, unavailable devices and
unit conversions beyond binary64. The workstation serializes GPU batches on a
shared queue and releases its context after a minute without a GPU batch.
"""
import ctypes as C
import ctypes.util
import os
import sys
import atexit
import threading
import time
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from scipy.special import ndtr

class UnsupportedBatch(ValueError): pass
class DeviceUnavailable(RuntimeError): pass

_KERNEL=r"""
#pragma OPENCL EXTENSION cl_khr_fp64 : enable
__kernel void intervals(__global const double *z,__global const double *h,
                        __global double *out,double alpha) {
    const size_t i=get_global_id(0);
    for(int side=0;side<2;side++) {
        double lo=0.,hi=16.;
        for(int k=0;k<55;k++) {
            const double v=(lo+hi)*0.5;
            const double t=side ? -z[i]-v : z[i]-v;
            const double tail=alpha*atan2(h[i],t)/3.1415926535897932384626433832795;
            const double sf=.5*erfc(v*0.70710678118654752440084436210485);
            if(sf>tail) lo=v; else hi=v;
        }
        out[2*i+side]=hi;
    }
}
"""

def _cpu_radii(z,h,a):
    out=np.empty((len(z),2))
    for j,base in enumerate((z,-z)):
        lo=np.zeros_like(z);hi=np.full_like(z,16.)
        for _ in range(55):
            mid=.5*(lo+hi);below=ndtr(-mid)>a*np.arctan2(h,base-mid)/np.pi
            lo=np.where(below,mid,lo);hi=np.where(below,hi,mid)
        out[:,j]=hi
    return out

def batch_normal(x,se,center,scale,alpha,session=None):
    """Return (lower, upper) arrays; model unchanged. Raise UnsupportedBatch for scalar routing.

    Bound: |z|<=1e4, h>=1e-4 and 0<=v<=16 imply both tail allocations
    >=1e-7*atan2(1e-4,10016)/pi > 3e-16, while Phi(-16)<1e-57.
    For each endpoint Phi(-v) decreases, the allocation increases, so 55
    halvings enclose the root to binary64 rounding. No fast-math or FP32.
    """
    x=np.asarray(x,dtype=np.float64);se=np.asarray(se,dtype=np.float64)
    if x.ndim!=1 or x.shape!=se.shape or not 1<=x.size<=5000 or not np.isfinite(x).all() or not np.isfinite(se).all() or np.any(se<=0):raise UnsupportedBatch('Invalid or missing observations; split the observed rows.')
    if not np.isfinite(center) or not np.isfinite(scale) or scale<=0 or not 1e-7<=alpha<=.20:raise UnsupportedBatch('Use scalar inversion for this coverage or external scale.')
    with np.errstate(over='ignore',under='ignore',invalid='ignore'):
        z=np.ascontiguousarray((x-center)/se);h=np.ascontiguousarray(scale/se)
    if not np.all((np.abs(z)<=10000)&(h>=1.e-4)&(h<=10000.)):raise UnsupportedBatch('Reference outside the validated batch range.')
    r=_cpu_radii(z,h,alpha) if session is None else session.radii(z,h,alpha)
    if not np.all(np.isfinite(r)&(r>0)&(r<16)):raise UnsupportedBatch('Device returned an invalid endpoint.')
    if session is not None:
        # Independent host certificate in pivot units for each GPU endpoint.
        for j,base in enumerate((z,-z)):
            v=r[:,j];delta=(128*np.finfo(np.float64).eps)*(1+v)
            for lo in (True,False):
                p=v-delta if lo else v+delta
                margin=ndtr(-p)-alpha*np.arctan2(h,base-p)/np.pi
                if np.any(margin<0 if lo else margin>0):
                    raise UnsupportedBatch('GPU endpoint did not satisfy both host-side bounds.')
    with np.errstate(over='ignore'):
        lower=x-r[:,0]*se;upper=x+r[:,1]*se
    if not np.all(np.isfinite(lower)&np.isfinite(upper)&(lower<x)&(upper>x)):raise UnsupportedBatch('Result requires scalar recentering.')
    return lower,upper

P=C.c_void_p;U=C.c_uint32;UL=C.c_uint64;I=C.c_int32;S=C.c_size_t
class OpenCLIntervals:
    """Host adapter to the installed OpenCL ICD. Compiles only the fixed kernel above."""
    def __init__(self,device_name=None):
        try:
            if sys.platform=='win32':
                self.lib=C.WinDLL(os.path.join(os.environ['SystemRoot'],'System32','OpenCL.dll'),winmode=0x800)
            else:
                lib=ctypes.util.find_library('OpenCL')
                if not lib:raise DeviceUnavailable('No system OpenCL driver.')
                self.lib=C.CDLL(lib)
        except OSError as exc:raise DeviceUnavailable('System OpenCL driver unavailable.') from exc
        def fn(n,rest,*args):
            f=getattr(self.lib,'cl'+n);f.restype=rest;f.argtypes=args;return f
        self.plat=fn('GetPlatformIDs',I,U,P,P);self.dev=fn('GetDeviceIDs',I,P,UL,U,P,P);self.info=fn('GetDeviceInfo',I,P,U,S,P,P)
        self.ctx=fn('CreateContext',P,P,U,P,P,P,P);self.queue=fn('CreateCommandQueue',P,P,P,UL,P)
        self.prog=fn('CreateProgramWithSource',P,P,U,P,P,P);self.build=fn('BuildProgram',I,P,U,P,P,P,P);self.kernel=fn('CreateKernel',P,P,C.c_char_p,P)
        self.buf=fn('CreateBuffer',P,P,UL,S,P,P);self.arg=fn('SetKernelArg',I,P,U,S,P)
        self.exec=fn('EnqueueNDRangeKernel',I,P,P,U,P,P,P,U,P,P);self.read=fn('EnqueueReadBuffer',I,P,P,U,S,S,P,U,P,P)
        self.resources=[];self.release={k:fn('Release'+k,I,P) for k in ('Context','CommandQueue','Program','Kernel','MemObject')}
        def string(d,k):
            l=S();self.ck(self.info(d,k,0,None,C.byref(l)));data=C.create_string_buffer(l.value)
            self.ck(self.info(d,k,l.value,data,None));return data.value.decode(errors='replace')
        def number(d,k,typ):
            v=typ();self.ck(self.info(d,k,C.sizeof(v),C.byref(v),None));return v.value
        count=U();self.ck(self.plat(0,None,C.byref(count)))
        pp=(P*count.value)();self.ck(self.plat(count.value,pp,None));self.devices=[];chosen=None
        for platform in pp:
            n=U()
            if self.dev(platform,4,0,None,C.byref(n)) or not n.value:continue
            ds=(P*n.value)();self.ck(self.dev(platform,4,n.value,ds,None))
            for d in ds:
                desc=dict(device=string(d,0x102b),vendor=string(d,0x102c),driver=string(d,0x102d),version=string(d,0x102f),fp64='cl_khr_fp64' in string(d,0x1030).split(),compute_units=number(d,0x1002,U),global_bytes=number(d,0x101f,UL),unified_host_memory=bool(number(d,0x1035,U)))
                self.devices.append(desc)
                key=lambda item:(not item['unified_host_memory'],item['global_bytes'])
                if desc['fp64'] and (device_name is None or device_name.lower() in desc['device'].lower()) and (chosen is None or key(desc)>key(chosen[1])):chosen=(d,desc)
        if chosen is None:raise DeviceUnavailable('No matching GPU with cl_khr_fp64: '+str(self.devices))
        d,self.device=chosen
        try:
            e=I();de=(P*1)(d)
            self.context=self.keep('Context',self.ctx(None,1,de,None,None,C.byref(e)),e.value)
            self.q=self.keep('CommandQueue',self.queue(self.context,d,0,C.byref(e)),e.value)
            src=(C.c_char_p*1)(_KERNEL.encode('ascii'))
            self.program=self.keep('Program',self.prog(self.context,1,src,None,C.byref(e)),e.value)
            self.ck(self.build(self.program,1,de,None,None,None))
            self.k=self.keep('Kernel',self.kernel(self.program,b'intervals',C.byref(e)),e.value)
        except BaseException:
            self.close();raise
    @staticmethod
    def ck(q):
        if q:raise DeviceUnavailable('OpenCL error '+str(q))
    def keep(self,kind,v,err):
        self.ck(err);self.resources.append((kind,v));return v
    def radii(self,z,h,a):
        if not self.resources:raise DeviceUnavailable('Closed OpenCL session.')
        out=np.empty((len(z),2),dtype=np.float64);e=I();mem=[]
        try:
            for i,arr in enumerate((z,h,out)):
                b=self.buf(self.context,4|32 if i<2 else 2,arr.nbytes,arr.ctypes.data if i<2 else None,C.byref(e));self.ck(e.value);mem.append(b)
                val=P(b);self.ck(self.arg(self.k,i,C.sizeof(val),C.byref(val)))
            v=C.c_double(a);self.ck(self.arg(self.k,3,C.sizeof(v),C.byref(v)));size=S(len(z))
            self.ck(self.exec(self.q,self.k,1,None,C.byref(size),None,0,None,None))
            self.ck(self.read(self.q,mem[-1],1,0,out.nbytes,out.ctypes.data,0,None,None))
            return out
        finally:
            for b in mem:self.release['MemObject'](b)
    def close(self):
        for kind,v in reversed(self.resources):self.release[kind](v)
        self.resources.clear()
    def __enter__(self):return self
    def __exit__(self,*_):self.close()

_lock=threading.Lock()
_cache_state=threading.Condition(_lock)
_session=None
_auto_error=None
_idle_seconds=60.
_idle_deadline=0.
_idle_worker=None

def _release_locked():
    global _session
    if _session is not None:
        try:_session.close()
        finally:
            _session=None
            _cache_state.notify_all()

def _release_when_idle():
    global _idle_worker
    with _cache_state:
        try:
            while _session is not None:
                remaining=_idle_deadline-time.monotonic()
                if remaining<=0:
                    _release_locked()
                    return
                _cache_state.wait(timeout=remaining)
        finally:
            _idle_worker=None
            _cache_state.notify_all()

def _finished_gpu_batch_locked():
    # A single daemon per warm period, never a Timer per request. Updating the
    # deadline needs no wake-up unless it moves earlier than the previous one.
    global _idle_deadline,_idle_worker
    new_deadline=time.monotonic()+_idle_seconds
    shortened=new_deadline<_idle_deadline
    _idle_deadline=new_deadline
    if _idle_worker is None:
        _idle_worker=threading.Thread(target=_release_when_idle,name='oryvia-opencl-idle',daemon=True)
        _idle_worker.start()
    elif shortened:_cache_state.notify_all()

@atexit.register
def _close_cached():
    with _cache_state:_release_locked()

def dispatch_normal(x,se,center,scale,alpha,mode='cpu',cpu_workers=1):
    """Return (lower, upper, backend metadata). Caller handles UnsupportedBatch via reference.

    Explicit 'opencl' warms a local session. 'auto' can start it for >=1024
    eligible rows when this workstation's launcher sets ORYVIA_PREFER_GPU=1;
    otherwise it only reuses an already warm GPU. CPU never opens a driver.
    The lock serializes OpenCL's mutable queue/kernel arguments across jobs.
    """
    global _session,_auto_error
    if mode not in ('cpu','auto','opencl'):raise ValueError('Unknown normal batch execution mode.')
    if type(cpu_workers)!=int or not 1<=cpu_workers<=24:raise ValueError('cpu_workers must be between 1 and 24.')
    reason=None;init_ms=None
    if mode!='cpu':
        with _lock:
            try:
                may_probe=mode=='opencl' or (len(x)>=1024 and os.environ.get('ORYVIA_PREFER_GPU')=='1' and _auto_error is None)
                if may_probe and _session is None:
                    started=time.perf_counter()
                    try:_session=OpenCLIntervals();_auto_error=None
                    finally:init_ms=(time.perf_counter()-started)*1000.
                if _session is not None and (mode=='opencl' or len(x)>=1024):
                    try:lo,hi=batch_normal(x,se,center,scale,alpha,_session)
                    finally:_finished_gpu_batch_locked()
                    return lo,hi,dict(backend='opencl_fp64',device=_session.device['device'],host_certified=True,
                        session_was_cold=init_ms is not None,driver_initialization_ms=init_ms,idle_release_seconds=_idle_seconds)
                reason=_auto_error or 'Small batch or automatic GPU preference not enabled; using the CPU.'
            except DeviceUnavailable as exc:
                reason=_auto_error=str(exc)
                _release_locked()
    workers=min(cpu_workers,os.cpu_count() or 1) if len(x)>=4096 else 1
    if workers==1:
        lo,hi=batch_normal(x,se,center,scale,alpha)
    else:
        if len(x)>5000 or len(x)!=len(se):raise UnsupportedBatch('Invalid number of observed rows.')
        size=(len(x)+workers-1)//workers;cuts=[slice(i,min(i+size,len(x))) for i in range(0,len(x),size)]
        with ThreadPoolExecutor(max_workers=workers) as pool:
            pairs=list(pool.map(lambda i:batch_normal(x[i],se[i],center,scale,alpha),cuts))
        lo,hi=map(np.concatenate,zip(*pairs))
    return lo,hi,dict(backend='vectorized_cpu_fp64',device='CPU',cpu_workers=workers,fallback_reason=reason,driver_initialization_ms=init_ms)
