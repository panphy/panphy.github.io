"""The solid shapes of the scanned rocks and logs, for the physics: work/*.tri -> shapes.bin and shapes.js (and shapes2).

Run it in the working folder after prep_rocks.py and prep_maps.py, with sdf.c built as ./sdf. Give a folder to write to.
"""
import json, os, struct, subprocess, sys
import numpy as np, trimesh, fast_simplification

# name: grid cells across the shape
SETS = {
    'shapes': {**{f'a{i}': 64 for i in range(6)}, **{f'b{i}': 64 for i in range(7)}, 'c0': 72, 'log0': 120, 'stump0': 80},
    'shapes2': {**{f'n{i}': 66 for i in range(5)}, 'qlog0': 110},
}
out = sys.argv[1] if len(sys.argv) > 1 else 'out'
os.makedirs(out, exist_ok=True)
for name, shapes in SETS.items():
    data, index = b'', []
    for r, cells in shapes.items():
        tri = f'work/{r}.tri'
        if r[0] not in 'ab':  # the larger scans are simplified first
            t = np.fromfile(tri, 'f4').reshape(-1, 3)
            m = trimesh.Trimesh(np.round(t, 5), np.arange(len(t)).reshape(-1, 3))
            m.merge_vertices()
            v, f = fast_simplification.simplify(m.vertices.astype('f4'), m.faces, target_count=6000)
            tri = f'work/{r}s.tri'
            v[f].astype('f4').tofile(tri)
        subprocess.run(['./sdf', tri, f'work/{r}.sdf', str(cells)], check=True)
        d = open(f'work/{r}.sdf', 'rb').read()
        head = struct.unpack('4f4i', d[:32])
        index.append(dict(n=r, o=head[:3], h=head[3], d=head[4:7], at=len(data)))
        data += d[32:]
    open(f'{out}/{name}.bin', 'wb').write(data)
    open(f'{out}/{name}.js', 'w').write('// Made from the 3D files: do not edit by hand.\nexport default ' + json.dumps(index) + ';\n')
    print(name, len(data), 'bytes')
