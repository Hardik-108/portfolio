"""Build the temporary editing samples from the local contact sheet."""
import array, json, math, subprocess
from pathlib import Path

root = Path(__file__).resolve().parents[1]
out = root / 'public/reels'
out.mkdir(exist_ok=True, parents=True)
waves = {}

def ff(*args):
    return subprocess.check_output(['ffmpeg','-v','error','-y',*args])

def describe(name, base, seconds=8):
    ff('-i',base+'.mp4','-frames:v','1','-q:v','2',base+'.jpg')
    ff('-i',base+'.mp4','-vf',f'fps=1,scale=96:170,crop=96:84,tile={seconds}x1','-frames:v','1','-q:v','3',base+'-strip.jpg')
    audio = array.array('f',ff('-i',base+'.mp4','-ar','8000','-ac','1','-f','f32le','-'))
    levels = [max(map(abs,audio[j:j+160])) for j in range(0,seconds*8000,160)]
    waves[name] = [round(100*a/max(levels)) for a in levels]
    print(name,flush=True)

for i,(name,x,y,focus) in enumerate([
    ('altitude',2,2,.67), ('after-hours',473,2,.68),
    ('motion',2,838,.51), ('haven',473,838,.58)
]):
    base = str(out / name)
    # Wide, high detail, low detail, then return to the opening framing.
    zoom = 'if(lt(on,60),1+on*.003,if(lt(on,96),1.82-(on-60)*.006,if(lt(on,144),1.6+(on-96)*.004,1.2-(on-144)*.00425)))'
    cy = f'if(lt(on,60),{focus},if(lt(on,96),.19,if(lt(on,144),.83,{focus})))'
    vf = f"crop=464:826:{x}:{y},scale=1800:3200,zoompan=z='{zoom}':x='(iw-iw/zoom)*.5':y='(ih-ih/zoom)*{cy}':d=192:s=450x800:fps=24,format=yuv420p"
    # Soft filtered air and swells for testing audio, without a music bed.
    af = f"lowpass=f={600+i*340},volume='0.5+1.5*sin(t*{1.6+i*.4})^2+3*exp(-6*abs(t-2.5))+2*exp(-5*abs(t-4))+3*exp(-6*abs(t-6))':eval=frame,afade=in:d=0.3,afade=out:st=7.5:d=0.5"
    ff('-i',str(root/'samples/reels.png'),'-f','lavfi','-i',f'anoisesrc=color=pink:amplitude=0.12:d=8:seed={27+i}', '-vf',vf,'-af',af,'-c:v','libx264','-threads','4','-crf','21','-g','12','-c:a','aac','-b:a','64k','-movflags','+faststart',base+'.mp4')
    describe(name, base)

# A fifth demo cut made exclusively from the existing samples.
base = str(out / 'sequence')
inputs = []
filters = []
for i,name in enumerate(['motion','altitude','after-hours','haven']):
    inputs.extend(['-ss','2.5','-t','2','-i',str(out / (name+'.mp4'))])
    filters.append(f'[{i}:v]setpts=PTS-STARTPTS,hue=s=0[v{i}];[{i}:a]asetpts=PTS-STARTPTS,afade=in:d=0.08,afade=out:st=1.92:d=0.08[a{i}]')
filters.append(''.join(f'[v{i}][a{i}]' for i in range(4))+'concat=n=4:v=1:a=1[v][a]')
ff(*inputs,'-filter_complex',';'.join(filters),'-map','[v]','-map','[a]','-c:v','libx264','-crf','21','-g','8','-c:a','aac','-movflags','+faststart',base+'.mp4')
describe('sequence',base)
# Short test edits for checking carousel transitions with uneven clip lengths.
for name,source,offset,seconds,grade in [
    ('drift','altitude',2,4,'hflip,eq=saturation=0.65:contrast=1.12'),
    ('neon','after-hours',2.75,5,'hue=h=45,eq=contrast=1.08'),
    ('pulse','motion',3,4,'hflip,eq=saturation=1.4')
]:
    base = str(out / name)
    ff('-ss',str(offset),'-i',str(out/(source+'.mp4')),'-t',str(seconds),
       '-vf',grade,'-af',f'afade=in:d=0.1,afade=out:st={seconds-.2}:d=0.2',
       '-c:v','libx264','-crf','20','-g','6','-c:a','aac','-movflags','+faststart',base+'.mp4')
    describe(name,base,seconds)

(root/'app/demo-waves.json').write_text(json.dumps(waves))
