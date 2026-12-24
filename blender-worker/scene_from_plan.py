import argparse, json, math, os, sys, subprocess, shutil
from pathlib import Path
import bpy
from mathutils import Vector

ALLOWED = {"cube", "sphere", "cylinder", "cone", "torus", "monkey", "text", "plane"}

def fail(message):
    raise SystemExit(message)

def color(value):
    if not isinstance(value, list) or len(value) not in (3, 4):
        return (0.22, 0.48, 0.9, 1.0)
    vals = [max(0.0, min(1.0, float(x))) for x in value]
    if len(vals) == 3: vals.append(1.0)
    return tuple(vals)

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--plan-file", required=True)
    parser.add_argument("--output", required=True)
    blender_args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    args = parser.parse_args(blender_args)
    plan = json.loads(Path(args.plan_file).read_text())
    if not isinstance(plan, dict): fail("Scene plan must be an object")
    objects = plan.get("objects", [])
    if not isinstance(objects, list) or not 1 <= len(objects) <= 60: fail("Scene must contain 1 to 60 objects")
    duration = int(plan.get("duration_seconds", 5))
    fps = int(plan.get("fps", 24))
    if not 2 <= duration <= 120 or fps not in (24, 30): fail("Duration must be 2-120 seconds and FPS 24 or 30")
    bpy.ops.object.select_all(action="SELECT"); bpy.ops.object.delete(use_global=False)
    scene = bpy.context.scene
    try:
        scene.render.engine = "BLENDER_EEVEE_NEXT"
    except TypeError:
        scene.render.engine = "BLENDER_EEVEE"
    test_mode = os.environ.get("AI_COMPANY_RENDER_TEST") == "1"
    test_segments = os.environ.get("AI_COMPANY_RENDER_TEST_SEGMENTS") == "1"
    scene.render.resolution_x = 320 if test_mode else 1280; scene.render.resolution_y = 180 if test_mode else 720; scene.render.resolution_percentage = 100
    scene.render.fps = fps; scene.frame_start = 1; total_frames = (fps + 2) if test_segments else (2 if test_mode else duration * fps); scene.frame_end = total_frames
    scene.world.color = (0.035, 0.045, 0.07)
    for index, item in enumerate(objects):
        if not isinstance(item, dict) or item.get("type") not in ALLOWED: fail("Unsupported object at index " + str(index))
        kind = item["type"]
        loc = item.get("location", [0, 0, 0]); scale = item.get("scale", [1, 1, 1]); rot = item.get("rotation", [0, 0, 0])
        if any(not isinstance(v, list) or len(v) != 3 for v in (loc, scale, rot)): fail("Invalid transform")
        if any(abs(float(v)) > 30 for v in loc) or any(not 0.05 <= abs(float(v)) <= 10 for v in scale): fail("Transform outside safe range")
        if kind == "cube": bpy.ops.mesh.primitive_cube_add(size=1, location=loc)
        elif kind == "sphere": bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, location=loc)
        elif kind == "cylinder": bpy.ops.mesh.primitive_cylinder_add(vertices=32, location=loc)
        elif kind == "cone": bpy.ops.mesh.primitive_cone_add(vertices=32, location=loc)
        elif kind == "torus": bpy.ops.mesh.primitive_torus_add(major_segments=48, minor_segments=12, location=loc)
        elif kind == "monkey": bpy.ops.mesh.primitive_monkey_add(location=loc)
        elif kind == "plane": bpy.ops.mesh.primitive_plane_add(size=1, location=loc)
        else:
            bpy.ops.object.text_add(location=loc); bpy.context.object.data.body = str(item.get("text", "AI Company"))[:80]
        obj = bpy.context.object
        obj.name = str(item.get("name", kind + "_" + str(index)))[:80]
        obj.scale = tuple(float(x) for x in scale); obj.rotation_euler = tuple(math.radians(float(x)) for x in rot)
        mat = bpy.data.materials.new(name=obj.name + "_Material"); mat.diffuse_color = color(item.get("color"))
        mat.use_nodes = True
        bsdf = mat.node_tree.nodes.get("Principled BSDF")
        if bsdf:
            bsdf.inputs["Base Color"].default_value = color(item.get("color"))
            bsdf.inputs["Metallic"].default_value = max(0, min(1, float(item.get("metallic", 0.15))))
            bsdf.inputs["Roughness"].default_value = max(0.05, min(1, float(item.get("roughness", 0.35))))
        obj.data.materials.append(mat)
        motion = item.get("motion") if isinstance(item.get("motion"), dict) else {}
        start_loc = motion.get("start_location", loc)
        end_loc = motion.get("end_location", loc)
        start_rot = motion.get("start_rotation", rot)
        end_rot = motion.get("end_rotation", [float(rot[0]), float(rot[1]), float(rot[2]) + 360.0])
        start_scale = motion.get("start_scale", scale)
        end_scale = motion.get("end_scale", scale)
        for values, low, high, label in ((start_loc, -20, 20, "start_location"), (end_loc, -20, 20, "end_location"), (start_rot, -3600, 3600, "start_rotation"), (end_rot, -3600, 3600, "end_rotation"), (start_scale, 0.05, 8, "start_scale"), (end_scale, 0.05, 8, "end_scale")):
            if not isinstance(values, list) or len(values) != 3 or any(not isinstance(v, (int, float)) or not math.isfinite(v) or v < low or v > high for v in values):
                fail("Invalid animation " + label)
        obj.location = tuple(float(x) for x in start_loc); obj.rotation_euler = tuple(math.radians(float(x)) for x in start_rot); obj.scale = tuple(float(x) for x in start_scale)
        obj.keyframe_insert(data_path="location", frame=1); obj.keyframe_insert(data_path="rotation_euler", frame=1); obj.keyframe_insert(data_path="scale", frame=1)
        obj.location = tuple(float(x) for x in end_loc); obj.rotation_euler = tuple(math.radians(float(x)) for x in end_rot); obj.scale = tuple(float(x) for x in end_scale)
        obj.keyframe_insert(data_path="location", frame=scene.frame_end); obj.keyframe_insert(data_path="rotation_euler", frame=scene.frame_end); obj.keyframe_insert(data_path="scale", frame=scene.frame_end)
        # Blender defaults new keyframes to Bezier interpolation; avoid version-specific Action.fcurves APIs.
    camera_data = bpy.data.cameras.new("AI Company Camera"); camera = bpy.data.objects.new("AI Company Camera", camera_data); scene.collection.objects.link(camera)
    camera.location = (8, -11, 7); camera.rotation_euler = (Vector((0, 0, 0)) - camera.location).to_track_quat("-Z", "Y").to_euler(); camera_data.lens = 45; scene.camera = camera
    def area(name, location, power, size):
        data = bpy.data.lights.new(name, "AREA"); data.energy = power; data.shape = "DISK"; data.size = size
        obj = bpy.data.objects.new(name, data); scene.collection.objects.link(obj); obj.location = location
        obj.rotation_euler = (Vector((0,0,0))-obj.location).to_track_quat("-Z","Y").to_euler()
    area("Key Light", (4,-4,8), 1600, 6); area("Fill Light", (-5,-2,4), 900, 5); area("Rim Light", (0,5,6), 1300, 4)
    if hasattr(scene.render.image_settings, "media_type"): scene.render.image_settings.media_type = "VIDEO"
    scene.render.image_settings.file_format = "FFMPEG"; scene.render.ffmpeg.format = "MPEG4"; scene.render.ffmpeg.codec = "H264"; scene.render.ffmpeg.constant_rate_factor = "MEDIUM"; scene.render.filepath = args.output
    scene.render.threads_mode = "FIXED"; scene.render.threads = 2
    try:
        scene.view_settings.view_transform = "AgX"
    except TypeError:
        scene.view_settings.view_transform = "Standard"
    output = Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)
    chunk_frames = fps * (1 if test_segments else 10)
    parts = []
    for part_index, start_frame in enumerate(range(1, total_frames + 1, chunk_frames)):
        end_frame = min(total_frames, start_frame + chunk_frames - 1)
        scene.frame_start = start_frame
        scene.frame_end = end_frame
        part_path = output.with_name(output.stem + f".part_{part_index:03d}.mp4")
        scene.render.filepath = str(part_path)
        bpy.ops.render.render(animation=True)
        if not part_path.exists() or part_path.stat().st_size < 1024:
            fail("Rendered segment missing or too small: " + part_path.name)
        parts.append(part_path)
    if len(parts) == 1:
        parts[0].replace(output)
    else:
        concat_file = output.with_suffix(".concat.txt")
        concat_file.write_text("".join("file '" + str(part).replace("'", "'\\''") + "'\n" for part in parts))
        ffmpeg = shutil.which("ffmpeg") or next((candidate for candidate in ("/usr/bin/ffmpeg", "/usr/local/bin/ffmpeg") if Path(candidate).is_file()), None)
        if not ffmpeg:
            fail("FFmpeg executable is missing from the Blender worker image; install ffmpeg and preserve /usr/bin in PATH")
        try:
            result = subprocess.run([ffmpeg, "-hide_banner", "-loglevel", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_file), "-c", "copy", "-movflags", "+faststart", str(output)], capture_output=True, text=True, timeout=600)
        except subprocess.TimeoutExpired:
            fail("FFmpeg segment joining exceeded 600 seconds")
        if result.returncode != 0:
            fail("FFmpeg segment joining failed: " + (result.stderr or result.stdout)[-3000:])
        for part in parts: part.unlink(missing_ok=True)
        concat_file.unlink(missing_ok=True)
    if not output.exists() or output.stat().st_size < 1024: fail("Final joined MP4 missing or too small")
    print(json.dumps({"ok": True, "output": str(output), "bytes": output.stat().st_size, "frames": total_frames, "segments": len(parts), "duration_seconds": duration if not test_mode else round(total_frames / fps, 3)}))

if __name__ == "__main__": main()
