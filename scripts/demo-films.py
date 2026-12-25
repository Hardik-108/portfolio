"""Build temporary landscape preview cuts from the generated contact sheet."""
import subprocess
from pathlib import Path

root = Path(__file__).resolve().parents[1]
out = root / 'public/films'
out.mkdir(parents=True, exist_ok=True)
for i, (name, x, y, fx, fy) in enumerate([
    ('long-way', 2, 2, .93, .74), ('night-drive', 838, 2, .52, .7),
    ('undertow', 2, 473, .89, .86), ('stillwater', 838, 473, .8, .45)
]):
    base = str(out / name)
    # Cut between an establishing shot, two details and the return wide.
    z = "if(lt(on,72),1+on*.0014,if(lt(on,132),1.85-(on-72)*.003,if(lt(on,192),1.32+(on-132)*.002,1.09-(on-192)*.0012)))"
    focus = f"if(between(on,132,191),{1-fx},{fx})"
    vf = f"crop=828:464:{x}:{y},scale=2496:1404,zoompan=z='{z}':x='(iw-iw/zoom)*{focus}':y='(ih-ih/zoom)*{fy}':d=264:s=960x540:fps=24,format=yuv420p"
    af = f"lowpass=f={700+i*320},volume='0.7+sin(t*1.4)^2':eval=frame,afade=in:d=0.3,afade=out:st=10.5:d=0.5"
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',str(root/'samples/film-studies.png'),
        '-f','lavfi','-i',f'anoisesrc=color=pink:amplitude=0.09:d=11:seed={44+i}',
        '-vf',vf,'-af',af,'-c:v','libx264','-threads','4','-crf','21','-g','12','-c:a','aac',
        '-b:a','64k','-movflags','+faststart',base+'.mp4'],check=True)
    subprocess.run(['ffmpeg','-loglevel','error','-y','-i',base+'.mp4','-frames:v','1','-q:v','2',base+'.jpg'],check=True)
