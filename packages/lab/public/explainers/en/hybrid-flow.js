/* The drawing kit inlined below is used under this licence:
MIT License

Copyright (c) 2026 Ryan

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

Fonts: Cairo, SIL Open Font License 1.1. */
const AZIMUTH = 45;
const ELEVATION = 30;
const SHADES = 4;
const RADIANS = Math.PI / 180;
const UNIT = Math.sqrt(1.6);
function cameraOf({ scale, azimuth = AZIMUTH, elevation = ELEVATION }) {
    const a = azimuth * RADIANS;
    const e = elevation * RADIANS;
    return { sinA: Math.sin(a), cosA: Math.cos(a), sinE: Math.sin(e), cosE: Math.cos(e), k: scale * UNIT };
}
function iso([x, y, z], projection) {
    const { origin } = projection;
    const { sinA, cosA, sinE, cosE, k } = cameraOf(projection);
    return [origin[0] + (x * sinA - y * cosA) * k, origin[1] + ((x * cosA + y * sinA) * sinE - z * cosE) * k];
}
function towardViewer(projection) {
    const { sinA, cosA } = cameraOf(projection);
    return [cosA, sinA];
}
function depthOf([x, y, z], projection) {
    const { sinA, cosA, sinE, cosE } = cameraOf(projection);
    return (x * cosA + y * sinA) * cosE + z * sinE;
}
const tenth = (value) => {
    const text = (Math.round(value * 10) / 10).toFixed(1).replace(/\.0$/, "");
    return text === "-0" ? "0" : text;
};
function pathOf(points, closed = false) {
    if (!points.length)
        return "";
    return points.map(([x, y], at) => `${at ? "L" : "M"}${tenth(x)} ${tenth(y)}`).join("") + (closed ? "Z" : "");
}
const joinPaths = (paths) => paths.filter(Boolean).join("");
function roundedPlan({ x, y, w, d, r }, steps = 8) {
    const radius = Math.max(0, Math.min(r, w / 2, d / 2));
    const corners = [
        [x + w - radius, y + radius, -90],
        [x + w - radius, y + d - radius, 0],
        [x + radius, y + d - radius, 90],
        [x + radius, y + radius, 180],
    ];
    const out = [];
    for (const [cx, cy, start] of corners) {
        const count = radius > 0 ? steps : 0;
        for (let step = 0; step <= count; step++) {
            const angle = (start + (count ? (90 * step) / count : 45)) * RADIANS;
            out.push([cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)]);
        }
    }
    return out;
}
function signedArea(points) {
    let area = 0;
    for (let index = 0; index < points.length; index++) {
        const [ax, ay] = points[index];
        const [bx, by] = points[(index + 1) % points.length];
        area += ax * by - bx * ay;
    }
    return area / 2;
}
const oriented = (points) => (signedArea(points) < 0 ? [...points].reverse() : points);
function convexHull(points) {
    const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    if (sorted.length < 3)
        return sorted;
    const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lower = [];
    for (const point of sorted) {
        while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], point) <= 0)
            lower.pop();
        lower.push(point);
    }
    const upper = [];
    for (let index = sorted.length - 1; index >= 0; index--) {
        const point = sorted[index];
        while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], point) <= 0)
            upper.pop();
        upper.push(point);
    }
    return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}
function runsOf(flags, want) {
    const count = flags.length;
    const runs = [];
    const start = flags.findIndex((flag, index) => flag !== flags[(index + count - 1) % count]);
    if (start < 0)
        return flags[0] === want ? [Array.from({ length: count + 1 }, (_, index) => index % count)] : [];
    let run = null;
    for (let step = 0; step < count; step++) {
        const index = (start + step) % count;
        if (flags[index] === want) {
            if (!run)
                run = [index];
            run.push((index + 1) % count);
        }
        else if (run) {
            runs.push(run);
            run = null;
        }
    }
    if (run)
        runs.push(run);
    return runs;
}
function extrude(ring, z, height, projection, options = {}) {
    const convex = options.convex ?? true;
    const count = ring.length;
    const counter = signedArea(ring) > 0;
    const [vx, vy] = towardViewer(projection);
    const { sinA, cosA } = cameraOf(projection);
    const normals = ring.map(([ax, ay], index) => {
        const [bx, by] = ring[(index + 1) % count];
        const dx = bx - ax;
        const dy = by - ay;
        const length = Math.hypot(dx, dy) || 1;
        return (counter ? [dy / length, -dx / length] : [-dy / length, dx / length]);
    });
    const facing = normals.map(([nx, ny]) => nx * vx + ny * vy > 1e-9);
    const top = ring.map(([x, y]) => iso([x, y, z + height], projection));
    const bottom = ring.map(([x, y]) => iso([x, y, z], projection));
    const outline = [];
    const crease = [];
    for (const run of runsOf(facing, false))
        outline.push(pathOf(run.map((index) => top[index])));
    for (const run of runsOf(facing, true)) {
        crease.push(pathOf(run.map((index) => top[index])));
        if (height > 0)
            outline.push(pathOf(run.map((index) => bottom[index])));
    }
    if (height > 0) {
        for (let index = 0; index < count; index++) {
            if (facing[(index + count - 1) % count] !== facing[index])
                outline.push(pathOf([top[index], bottom[index]]));
        }
    }
    let fill;
    if (convex) {
        fill = pathOf(convexHull([...top, ...bottom]), true);
    }
    else {
        const parts = [pathOf(oriented(top), true), pathOf(oriented(bottom), true)];
        for (let index = 0; index < count; index++) {
            if (!facing[index])
                continue;
            const next = (index + 1) % count;
            parts.push(pathOf(oriented([top[index], top[next], bottom[next], bottom[index]]), true));
        }
        fill = parts.join("");
    }
    const buckets = Array.from({ length: SHADES }, () => []);
    if (height > 0) {
        const [lx, ly] = [-sinA, cosA];
        for (let index = 0; index < count; index++) {
            if (!facing[index])
                continue;
            const [nx, ny] = normals[index];
            const lit = (nx * lx + ny * ly + 1) / 2;
            const shade = Math.min(SHADES - 1, Math.max(0, Math.floor(lit * SHADES)));
            const next = (index + 1) % count;
            buckets[shade].push(pathOf(oriented([top[index], top[next], bottom[next], bottom[index]]), true));
        }
    }
    let bevel;
    if (options.bevel && options.bevel > 0) {
        const by = options.bevel;
        const inset = ring.map(([x, y], index) => {
            const [ax, ay] = normals[(index + count - 1) % count];
            const [bx, by2] = normals[index];
            const mx = ax + bx;
            const my = ay + by2;
            const length = Math.hypot(mx, my) || 1;
            return [x - (mx / length) * by, y - (my / length) * by];
        });
        const insetTop = inset.map(([x, y]) => iso([x, y, z + height], projection));
        bevel = runsOf(facing, true)
            .map((run) => pathOf([top[run[0]], ...run.slice(1, -1).map((index) => insetTop[index]), top[run[run.length - 1]]]))
            .join("");
    }
    return {
        fill,
        outline: outline.join(""),
        crease: crease.join(""),
        top: pathOf(oriented(top), true),
        shades: buckets.map((paths) => paths.join("")),
        bevel,
    };
}
const ringOf = (plan, steps = 8) => roundedPlan(plan, steps);
function slabOf(plan, z, height, projection, steps = 8, bevel = 0) {
    return extrude(ringOf(plan, steps), z, height, projection, { convex: true, bevel });
}
function circleRing(cx, cy, radius, steps = 40) {
    return Array.from({ length: steps }, (_, step) => {
        const angle = (step / steps) * Math.PI * 2;
        return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
    });
}
function cylinder(cx, cy, radius, z, height, projection, steps = 32, bevel = 0) {
    return extrude(circleRing(cx, cy, radius, steps), z, height, projection, { convex: true, bevel });
}
const insetPlan = ({ x, y, w, d, r }, by) => ({ x: x + by, y: y + by, w: w - by * 2, d: d - by * 2, r: Math.max(0, r - by) });
function onTop(points, z, projection, closed = false) {
    return pathOf(points.map(([x, y]) => iso([x, y, z], projection)), closed);
}
const planOutline = (plan, z, projection, steps = 8) => onTop(ringOf(plan, steps), z, projection, true);
const lineOnTop = (from, to, z, projection) => onTop([from, to], z, projection);
const segment = (from, to, projection) => pathOf([iso(from, projection), iso(to, projection)]);
const rise = (at, from, to, projection) => segment([at[0], at[1], from], [at[0], at[1], to], projection);
const ring = (cx, cy, radius, z, projection, steps = 40) => onTop(circleRing(cx, cy, radius, steps), z, projection, true);
const pointsAt = (points, projection) => points.map((point) => iso(point, projection));
function dotGrid(x, y, columns, rows, gap, z, projection) {
    const dots = [];
    for (let row = 0; row < rows; row++) {
        for (let column = 0; column < columns; column++)
            dots.push(iso([x + column * gap, y + row * gap, z], projection));
    }
    return dots;
}
function corners({ x, y, w, d }, inset = 0) {
    return [
        [x + inset, y + inset],
        [x + w - inset, y + inset],
        [x + inset, y + d - inset],
        [x + w - inset, y + d - inset],
    ];
}
function boxCorners({ x, y, w, d }, z0, z1) {
    const out = [];
    for (const px of [x, x + w])
        for (const py of [y, y + d])
            for (const z of [z0, z1])
                out.push([px, py, z]);
    return out;
}
function knurl(cx, cy, radius, z0, z1, count, projection, inset = 0.4) {
    const [vx, vy] = towardViewer(projection);
    const lines = [];
    for (let index = 0; index < count; index++) {
        const angle = (index / count) * Math.PI * 2;
        const nx = Math.cos(angle);
        const ny = Math.sin(angle);
        if (nx * vx + ny * vy < 0.15)
            continue;
        lines.push(segment([cx + radius * nx, cy + radius * ny, z0 + inset], [cx + radius * nx, cy + radius * ny, z1 - inset], projection));
    }
    return lines.join("");
}
function sideArc(cx, cy, radius, z, projection, steps = 24) {
    const [vx, vy] = towardViewer(projection);
    const facing = Math.atan2(vy, vx);
    const points = [];
    for (let step = 0; step <= steps; step++) {
        const angle = facing - Math.PI / 2 + (step / steps) * Math.PI;
        points.push(iso([cx + radius * Math.cos(angle), cy + radius * Math.sin(angle), z], projection));
    }
    return pathOf(points);
}
function ringSeam(ring, z, projection) {
    const count = ring.length;
    const counter = signedArea(ring) > 0;
    const [vx, vy] = towardViewer(projection);
    const facing = ring.map(([ax, ay], index) => {
        const [bx, by] = ring[(index + 1) % count];
        const dx = bx - ax;
        const dy = by - ay;
        const [nx, ny] = counter ? [dy, -dx] : [-dy, dx];
        return nx * vx + ny * vy > 1e-9;
    });
    return runsOf(facing, true).map((run) => pathOf(run.map((index) => iso([ring[index][0], ring[index][1], z], projection)))).join("");
}
const sideSeam = (plan, z, projection, steps = 8) => ringSeam(ringOf(plan, steps), z, projection);
function sideRing(center, radius, axis, projection, steps = 20) {
    const [px, py, pz] = center;
    const points = [];
    for (let step = 0; step < steps; step++) {
        const angle = (step / steps) * Math.PI * 2;
        const u = radius * Math.cos(angle);
        const v = radius * Math.sin(angle);
        points.push(iso(axis === "x" ? [px, py + u, pz + v] : [px + u, py, pz + v], projection));
    }
    return pathOf(points, true);
}
function coil(from, to, center, radius, turns, axis, projection, perTurn = 16) {
    const count = Math.max(1, Math.round(turns * perTurn));
    const back = [];
    const front = [];
    let run = [];
    let near = null;
    for (let index = 0; index <= count; index++) {
        const share = index / count;
        const angle = share * turns * Math.PI * 2;
        const u = radius * Math.cos(angle);
        const v = radius * Math.sin(angle);
        const along = from + (to - from) * share;
        const point = axis === "x" ? [along, center[0] + u, center[1] + v] : [center[0] + u, along, center[1] + v];
        const normal = axis === "x" ? [0, Math.cos(angle), Math.sin(angle)] : [Math.cos(angle), 0, Math.sin(angle)];
        const facing = depthOf(normal, projection) > 0;
        const flat = iso(point, projection);
        if (near === null)
            near = facing;
        if (facing !== near) {
            run.push(flat);
            (near ? front : back).push(pathOf(run));
            run = [flat];
            near = facing;
            continue;
        }
        run.push(flat);
    }
    if (run.length > 1)
        (near ? front : back).push(pathOf(run));
    return { back: back.join(""), front: front.join("") };
}
function topTicks(from, to, step, every, edge, z, lengths, projection, axis = "x") {
    const minor = [];
    const major = [];
    const first = Math.ceil(from / step) * step;
    for (let at = first, index = Math.round(first / step); at <= to + 1e-9; at += step, index++) {
        const big = index % every === 0;
        const length = big ? lengths[1] : lengths[0];
        const a = axis === "x" ? [at, edge] : [edge, at];
        const b = axis === "x" ? [at, edge + length] : [edge + length, at];
        (big ? major : minor).push(lineOnTop(a, b, z, projection));
    }
    return { minor: minor.join(""), major: major.join("") };
}
function sideTicks(from, to, step, every, face, top, lengths, projection, axis = "x") {
    const minor = [];
    const major = [];
    const first = Math.ceil(from / step) * step;
    for (let at = first, index = Math.round(first / step); at <= to + 1e-9; at += step, index++) {
        const big = index % every === 0;
        const length = big ? lengths[1] : lengths[0];
        const a = axis === "x" ? [at, face, top] : [face, at, top];
        const b = axis === "x" ? [at, face, top - length] : [face, at, top - length];
        (big ? major : minor).push(segment(a, b, projection));
    }
    return { minor: minor.join(""), major: major.join("") };
}
function radialTicks(cx, cy, radius, count, every, z, lengths, projection, from = 0, span = Math.PI * 2) {
    const minor = [];
    const major = [];
    const closed = Math.abs(span - Math.PI * 2) < 1e-9;
    const steps = closed ? count : count + 1;
    for (let index = 0; index < steps; index++) {
        const angle = from + (index / count) * span;
        const big = index % every === 0;
        const inner = radius - (big ? lengths[1] : lengths[0]);
        const sx = Math.sin(angle);
        const sy = -Math.cos(angle);
        (big ? major : minor).push(lineOnTop([cx + sx * inner, cy + sy * inner], [cx + sx * radius, cy + sy * radius], z, projection));
    }
    return { minor: minor.join(""), major: major.join("") };
}
const haloOf = (plan, z, height, projection) => slabOf(plan, z, height, projection).fill;
function axisVector(projection, [dx, dy, dz]) {
    const origin = iso([0, 0, 0], projection);
    const moved = iso([dx, dy, dz], projection);
    return [moved[0] - origin[0], moved[1] - origin[1]];
}
const fine = (value) => Math.round(value * 100) / 100;
function translateAlong(projection, by) {
    const [x, y] = axisVector(projection, by);
    return `translate(${fine(x)} ${fine(y)})`;
}
const thousandth = (value) => Math.round(value * 1000) / 1000;
function axesAt(at, z, projection) {
    const origin = iso([at[0], at[1], z], projection);
    const along = (point) => {
        const [px, py] = iso(point, projection);
        return [px - origin[0], py - origin[1]];
    };
    return { origin, x: along([at[0] + 1, at[1], z]), y: along([at[0], at[1] + 1, z]), z: along([at[0], at[1], z + 1]) };
}
const matrixOf = (u, v, origin) => `matrix(${thousandth(u[0])} ${thousandth(u[1])} ${thousandth(v[0])} ${thousandth(v[1])} ${thousandth(origin[0])} ${thousandth(origin[1])})`;
function holdStill(element, [dx, dy]) {
    const text = dx || dy ? `translate(${-dx} ${-dy})` : "";
    element.querySelectorAll("[data-hold]").forEach((node) => (text ? node.setAttribute("transform", text) : node.removeAttribute("transform")));
}
function topMatrix(at, z, projection, along = "x") {
    const { origin, x, y } = axesAt(at, z, projection);
    return along === "x" ? matrixOf(x, y, origin) : matrixOf([-y[0], -y[1]], x, origin);
}
function sideMatrix(at, z, projection, face) {
    const { origin, x, y, z: up } = axesAt(at, z, projection);
    const down = [-up[0], -up[1]];
    return face === "left" ? matrixOf(x, down, origin) : matrixOf([-y[0], -y[1]], down, origin);
}
function screenRise(height, projection) {
    const { cosE, k } = cameraOf(projection);
    return height * cosE * k;
}
function fitProjection(points, width, height, { pad = 24, headroom = 0, azimuth = AZIMUTH, elevation = ELEVATION } = {}) {
    const unit = { origin: [0, 0], scale: 1, azimuth, elevation };
    const flat = points.map((point) => iso(point, unit));
    const xs = flat.map(([x]) => x);
    const ys = flat.map(([, y]) => y);
    const left = Math.min(...xs);
    const right = Math.max(...xs);
    const up = Math.min(...ys);
    const down = Math.max(...ys);
    const scale = Math.min((width - pad * 2) / (right - left), (height - pad * 2 - headroom) / (down - up));
    return {
        origin: [width / 2 - ((left + right) / 2) * scale, headroom + (height - headroom) / 2 - ((up + down) / 2) * scale],
        scale,
        azimuth,
        elevation,
    };
}
const escape = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const attrs = (pairs) => Object.entries(pairs)
    .filter(([, value]) => value !== undefined && value !== false)
    .map(([key, value]) => ` ${key}="${escape(String(value))}"`)
    .join("");
function solidSvg(paths, { tone = "hi", crease = "faint", halo = false, lit = false, flat = false, className, inner = "" } = {}) {
    const parts = [];
    if (halo)
        parts.push(`<path class="iso-halo" d="${paths.fill}"/>`);
    parts.push(`<path class="iso-fill" d="${paths.fill}"/>`);
    if (!flat) {
        paths.shades.forEach((d, shade) => {
            if (d)
                parts.push(`<path class="iso-shade" data-shade="${shade}" d="${d}"/>`);
        });
        parts.push(`<path class="iso-top" d="${paths.top}"/>`);
    }
    if (crease !== "none" && paths.crease)
        parts.push(`<path class="iso-line iso-crease" data-tone="${crease}" d="${paths.crease}"/>`);
    if (crease !== "none" && paths.bevel)
        parts.push(`<path class="iso-line iso-bevel" data-tone="${crease}" d="${paths.bevel}"/>`);
    if (inner)
        parts.push(inner);
    parts.push(`<path class="iso-line iso-edge" data-tone="${tone}" d="${paths.outline}"/>`);
    return `<g${attrs({ class: className ? `iso-solid ${className}` : "iso-solid", "data-lit": lit ? "" : undefined, "data-seamless": paths.seamless ? "" : undefined })}>${parts.join("")}</g>`;
}
function lineSvg(d, { tone = "lo", dotted = false, dashed = false, flow = false, className, free } = {}) {
    if (!d)
        return "";
    return `<path${attrs({
        class: className ? `iso-line ${className}` : "iso-line",
        "data-tone": tone,
        "data-free": free === true ? "" : free || undefined,
        "data-dotted": dotted ? "" : undefined,
        "data-dashed": dashed ? "" : undefined,
        "data-flow": flow ? "" : undefined,
        d,
    })}/>`;
}
function dotsSvg(points, { size = 0.5, tone = "mid", pulse = false } = {}) {
    const dots = points
        .map(([x, y, alpha], index) => `<circle cx="${tenth(x)}" cy="${tenth(y)}" r="${size}"${alpha !== undefined && alpha < 1 ? ` fill-opacity="${Math.max(0, alpha).toFixed(2)}"` : ""}${pulse ? ` data-pulse="" style="--pulse-at:${(index * 137) % 1600}ms"` : ""}/>`)
        .join("");
    return `<g class="iso-dots" data-tone="${tone}">${dots}</g>`;
}
function fadedSvg(list, style = {}) {
    const groups = new Map();
    for (const entry of list) {
        const [d, alpha] = Array.isArray(entry) ? entry : [entry.d, entry.alpha];
        if (!d || !(alpha > 0.02))
            continue;
        const level = Math.min(1, Math.round(alpha * 20) / 20);
        groups.set(level, (groups.get(level) ?? "") + d);
    }
    return [...groups].map(([alpha, d]) => (alpha >= 1 ? lineSvg(d, style) : `<g opacity="${alpha.toFixed(2)}">${lineSvg(d, style)}</g>`)).join("");
}
function fadeLineSvg(points, { fade = [0, 0], tone = "lo", className, stops = 6 } = {}) {
    if (points.length < 2)
        return "";
    const ease = (t) => t * t * (3 - 2 * t);
    const hashOf = (text) => {
        let hash = 2166136261;
        for (let index = 0; index < text.length; index++)
            hash = Math.imul(hash ^ text.charCodeAt(index), 16777619);
        return (hash >>> 0).toString(36);
    };
    const lengths = [0];
    for (let index = 1; index < points.length; index++)
        lengths.push(lengths[index - 1] + Math.hypot(points[index][0] - points[index - 1][0], points[index][1] - points[index - 1][1]));
    const at = (length) => {
        let index = 1;
        while (index < points.length - 1 && lengths[index] < length)
            index++;
        const span = lengths[index] - lengths[index - 1] || 1;
        const t = Math.max(0, Math.min(1, (length - lengths[index - 1]) / span));
        return [points[index - 1][0] + (points[index][0] - points[index - 1][0]) * t, points[index - 1][1] + (points[index][1] - points[index - 1][1]) * t];
    };
    const pieceOf = (from, to) => [at(from), ...points.filter((_, index) => lengths[index] > from + 1e-6 && lengths[index] < to - 1e-6), at(to)];
    const total = lengths[lengths.length - 1];
    if (total < 1e-6)
        return "";
    let [start, end] = Array.isArray(fade) ? fade : [fade, fade];
    if (start + end > total) {
        const share = total / (start + end);
        start *= share;
        end *= share;
    }
    const paint = `var(--anatomy-${tone})`;
    const ramp = (piece, rising) => {
        const d = pathOf(piece);
        const [x1, y1] = piece[0];
        const [x2, y2] = piece[piece.length - 1];
        const id = `iso-fade-${hashOf(`${d}|${tone}|${rising}`)}`;
        const marks = Array.from({ length: stops + 1 }, (_, index) => {
            const t = index / stops;
            const alpha = ease(rising ? t : 1 - t);
            return `<stop offset="${t.toFixed(3)}" stop-opacity="${alpha.toFixed(3)}" style="stop-color:${paint}"/>`;
        }).join("");
        const gradient = `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${tenth(x1)}" y1="${tenth(y1)}" x2="${tenth(x2)}" y2="${tenth(y2)}">${marks}</linearGradient>`;
        return `<defs>${gradient}</defs><path${attrs({ class: className ? `iso-line ${className}` : "iso-line", "data-tone": tone, "data-free": rising ? "start" : "end", d, style: `stroke:url(#${id})` })}/>`;
    };
    const parts = [];
    if (start > 0.05)
        parts.push(ramp(pieceOf(0, start), true));
    if (total - end - start > 0.05)
        parts.push(lineSvg(pathOf(pieceOf(start, total - end)), { tone, className }));
    if (end > 0.05)
        parts.push(ramp(pieceOf(total - end, total), false));
    return `<g class="iso-fade">${parts.join("")}</g>`;
}
function wireSvg(from, to, { via = [], tone = "lo", dotted = false, dashed = false, flow = false, ends = "both", size = 1.2 } = {}) {
    const d = pathOf([from, ...via, to]);
    const end = ([x, y]) => `<circle class="iso-wire-end" cx="${tenth(x)}" cy="${tenth(y)}" r="${size}"/>`;
    return `<g class="iso-wire" data-tone="${tone}">${lineSvg(d, { tone, dotted, dashed, flow })}${ends === "both" || ends === "from" ? end(from) : ""}${ends === "both" || ends === "to" ? end(to) : ""}</g>`;
}
function faceTextSvg(transform, text, { size = 3, tone = "mid", anchor = "start" } = {}) {
    return `<text class="iso-face-text" data-tone="${tone}" transform="${transform}" font-size="${size}" text-anchor="${anchor}">${escape(text)}</text>`;
}
function groupSvg(children, extra = {}) {
    return `<g${attrs(extra)}>${Array.isArray(children) ? children.join("") : children}</g>`;
}
function figureSvg({ width, height, label, body, standalone = false, className }) {
    const style = standalone ? `<style>${ISO_CSS}</style>` : "";
    return `<svg${attrs({
        xmlns: "http://www.w3.org/2000/svg",
        class: `iso-svg${standalone ? " iso" : ""}${className ? ` ${className}` : ""}`,
        "data-theme": standalone || undefined,
        viewBox: `0 0 ${width} ${height}`,
        role: "img",
        "aria-label": label,
    })}>${style}${Array.isArray(body) ? body.join("") : body}</svg>`;
}
function swatchSvg(mark) {
    if (mark === "raised" || mark === "flat" || mark === "lit") {
        const body = mark === "flat" ? "M2 6.5 8 3.5 14 6.5 8 9.5Z" : "M2 4.5 8 1.5 14 4.5 14 6 8 9 2 6Z";
        const crease = mark === "flat" ? "" : `<path class="iso-swatch-crease" d="M2 4.5 8 7.5 14 4.5"/>`;
        return `<svg class="iso-swatch" data-mark="${mark}" viewBox="0 0 16 10" aria-hidden="true"><path d="${body}"/>${crease}</svg>`;
    }
    return `<svg class="iso-swatch" data-mark="${mark}" viewBox="0 0 16 10" aria-hidden="true"><path d="M1.5 5h13"/></svg>`;
}
function plateHtml({ fig, title, hint, readout = "", keys = [], caption, body }) {
    const corner = (name, text, extra = "") => `<span class="iso-plate-corner" data-corner="${name}"${extra}>${escape(text)}</span>`;
    const legend = keys.length || caption
        ? `<figcaption class="iso-legend">${keys.length ? `<span class="iso-keys">${keys.map((key) => `<span class="iso-key">${swatchSvg(key.mark)}${escape(key.label)}</span>`).join("")}</span>` : ""}${caption ? `<span class="iso-caption">${escape(caption)}</span>` : ""}</figcaption>`
        : "";
    return `<figure class="iso-figure"><div class="iso-plate"><div class="iso-plate-corners" aria-hidden="true">${corner("fig", fig)}${title ? corner("title", title) : ""}${hint ? corner("hint", hint) : ""}${corner("readout", readout, " data-readout")}</div>${body}</div>${legend}</figure>`;
}
function pageHtml({ title, theme = "dark", body, script = "", width = 650 }) {
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escape(title)}</title><style>${ISO_CSS}${PAGE_CSS.replace("__WIDTH__", String(width))}</style></head><body class="iso" data-theme="${theme}"><main class="iso-page">${body}</main>${script ? `<script type="module">${script.replace(/<\/(script)/gi, "<\\/$1")}<\/script>` : ""}</body></html>`;
}
const PAGE_CSS = `
*{box-sizing:border-box}
html{color-scheme:dark}
body[data-theme="light"]{color-scheme:light}
body{margin:0;background:var(--anatomy-page);color:var(--anatomy-text);font:14px/1.6 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}
.iso-page{width:min(__WIDTH__px,100% - 32px);margin:64px auto 96px}
`;
const ISO_CSS = `
.iso{
  --anatomy-page:#0b0b0b;--anatomy-card:#131313;--anatomy-text:#a3a3a3;--anatomy-strong:#e6e6e6;--anatomy-muted:#6e6e6e;
  --anatomy-paper:#131313;--anatomy-face:#1b1b1b;--anatomy-top:#1c1c1c;
  --anatomy-shade-0:#0f0f0f;--anatomy-shade-1:#121212;--anatomy-shade-2:#151515;--anatomy-shade-3:#181818;
  --anatomy-lit-top:#262626;--anatomy-lit-shade:#1d1d1d;
  --anatomy-hi:#d4d4d4;--anatomy-mid:#6a6a6a;--anatomy-lo:#3e3e3e;--anatomy-faint:#2a2a2a;--anatomy-lit:#ffffff;
  --anatomy-halo:#050505;--anatomy-halo-opacity:.9;--anatomy-dot:#e6e6e6;
  --anatomy-red:#ff6b6b;--anatomy-green:#6be0a0;--anatomy-blue:#6b9bff;
  --anatomy-weight:.6px;--anatomy-ease:cubic-bezier(.32,.72,0,1);
  --anatomy-mono:ui-monospace,"SF Mono",Menlo,Consolas,monospace;
  --anatomy-lift:inset 0 1px 0 0 #ffffff0a,inset 0 0 0 1px #ffffff06,0 0 0 1px #00000026,0 1px 1px -.5px #00000014,0 3px 3px -1.5px #00000014,0 6px 6px -3px #00000014,0 12px 12px -6px #00000014;
}
.iso[data-theme="light"]{
  --anatomy-page:#f2f2ef;--anatomy-card:#fbfbfa;--anatomy-text:#57575a;--anatomy-strong:#18181a;--anatomy-muted:#8c8c90;
  --anatomy-paper:#fbfbfa;--anatomy-face:#ffffff;--anatomy-top:#ffffff;
  --anatomy-shade-0:#dcdcd9;--anatomy-shade-1:#e5e5e2;--anatomy-shade-2:#ededea;--anatomy-shade-3:#f4f4f1;
  --anatomy-lit-top:#ffffff;--anatomy-lit-shade:#eeeeeb;
  --anatomy-hi:#26262a;--anatomy-mid:#8a8a8f;--anatomy-lo:#b4b4b8;--anatomy-faint:#d4d4d6;--anatomy-lit:#000000;
  --anatomy-halo:#8a8a80;--anatomy-halo-opacity:.32;--anatomy-dot:#3a3a3e;
  --anatomy-red:#e5484d;--anatomy-green:#30a46c;--anatomy-blue:#3e63dd;
  --anatomy-lift:inset 0 1px 0 0 #ffffff,0 0 0 1px #0000000f,0 1px 1px -.5px #0000000a,0 3px 3px -1.5px #0000000a,0 6px 6px -3px #0000000a,0 12px 12px -6px #0000000a;
}
.iso-svg{display:block;width:100%;height:auto;overflow:visible}
.iso-svg path,.iso-svg circle{vector-effect:non-scaling-stroke}
.iso-fill{fill:var(--anatomy-paper);stroke:none}
.iso-solid[data-lit]>.iso-fill{fill:var(--anatomy-face)}
.iso-shade,.iso-top{stroke:none}
.iso-shade[data-shade="0"]{fill:var(--anatomy-shade-0)}
.iso-shade[data-shade="1"]{fill:var(--anatomy-shade-1)}
.iso-shade[data-shade="2"]{fill:var(--anatomy-shade-2)}
.iso-shade[data-shade="3"]{fill:var(--anatomy-shade-3)}
.iso-top{fill:var(--anatomy-top)}
.iso-solid[data-lit]>.iso-top{fill:var(--anatomy-lit-top)}
.iso-solid[data-lit]>.iso-shade{fill:var(--anatomy-lit-shade)}
.iso-solid[data-seamless]>.iso-shade,.iso-solid[data-seamless]>.iso-top{stroke-width:.4;stroke-linejoin:round}
.iso-solid[data-seamless]>.iso-shade[data-shade="0"]{stroke:var(--anatomy-shade-0)}
.iso-solid[data-seamless]>.iso-shade[data-shade="1"]{stroke:var(--anatomy-shade-1)}
.iso-solid[data-seamless]>.iso-shade[data-shade="2"]{stroke:var(--anatomy-shade-2)}
.iso-solid[data-seamless]>.iso-shade[data-shade="3"]{stroke:var(--anatomy-shade-3)}
.iso-solid[data-seamless]>.iso-top{stroke:var(--anatomy-top)}
.iso-solid[data-seamless][data-lit]>.iso-top{stroke:var(--anatomy-lit-top)}
.iso-solid[data-seamless][data-lit]>.iso-shade{stroke:var(--anatomy-lit-shade)}
.iso-solid[data-lit]>.iso-edge{stroke:var(--anatomy-lit)}
.iso-halo{fill:var(--anatomy-halo);stroke:none;filter:blur(9px);opacity:var(--anatomy-halo-opacity);transform:translateY(3px)}
.iso-line{fill:none;stroke:var(--anatomy-lo);stroke-width:var(--anatomy-weight);stroke-linecap:round;stroke-linejoin:round}
.iso-line[data-tone="hi"]{stroke:var(--anatomy-hi)}
.iso-line[data-tone="mid"]{stroke:var(--anatomy-mid)}
.iso-line[data-tone="lo"]{stroke:var(--anatomy-lo)}
.iso-line[data-tone="faint"]{stroke:var(--anatomy-faint)}
.iso-line[data-tone="lit"]{stroke:var(--anatomy-lit)}
.iso-line[data-tone="red"]{stroke:var(--anatomy-red)}
.iso-line[data-tone="green"]{stroke:var(--anatomy-green)}
.iso-line[data-tone="blue"]{stroke:var(--anatomy-blue)}
.iso-line[data-dotted]{stroke-dasharray:.01 3.5;stroke-width:1}
.iso-line[data-dashed]{stroke-dasharray:3 3}
.iso-line[data-flow]{stroke-dasharray:2 6}
.iso-wire-end{fill:var(--anatomy-paper);stroke:var(--anatomy-lo);stroke-width:var(--anatomy-weight)}
.iso-wire[data-tone="hi"] .iso-wire-end{stroke:var(--anatomy-hi)}
.iso-wire[data-tone="mid"] .iso-wire-end{stroke:var(--anatomy-mid)}
.iso-wire[data-tone="faint"] .iso-wire-end{stroke:var(--anatomy-faint)}
.iso-wire[data-tone="lit"] .iso-wire-end{stroke:var(--anatomy-lit)}
.iso-dots circle{fill:var(--anatomy-dot);stroke:none;opacity:.32}
.iso-dots[data-tone="hi"] circle{opacity:.85}
.iso-dots[data-tone="mid"] circle{opacity:.45}
.iso-dots[data-tone="lo"] circle{opacity:.22}
.iso-dots[data-tone="faint"] circle{opacity:.12}
.iso-face-text{fill:var(--anatomy-mid);font-family:var(--anatomy-mono);letter-spacing:.04em}
.iso-face-text[data-tone="hi"]{fill:var(--anatomy-hi)}
.iso-face-text[data-tone="lo"]{fill:var(--anatomy-lo)}
.iso-face-text[data-tone="faint"]{fill:var(--anatomy-faint)}
.tb-body{fill:var(--anatomy-shade-2);stroke:none}
.tb-shine{fill:var(--anatomy-top);stroke:none}
.tb-shade{fill:var(--anatomy-shade-0);stroke:none}
.tb-ring{fill:none;stroke:var(--anatomy-lo);stroke-width:.45;stroke-linecap:butt;stroke-linejoin:round}
.tb-ring[data-tone="mid"]{stroke:var(--anatomy-mid)}
.tb-ring[data-tone="faint"]{stroke:var(--anatomy-faint)}
.tb-ring[data-tone="hi"]{stroke:var(--anatomy-hi)}
@keyframes iso-flow{to{stroke-dashoffset:-32}}
@keyframes iso-pulse{0%,100%{opacity:.18}12%{opacity:1}40%{opacity:.18}}
.iso-line[data-flow]{animation:iso-flow 1600ms linear infinite}
.iso-dots circle[data-pulse]{animation:iso-pulse 1600ms steps(1,end) infinite;animation-delay:var(--pulse-at,0ms)}
.iso-figure{margin:32px 0 36px}
.iso-plate{position:relative;padding:52px 24px;border-radius:0;background:var(--anatomy-card);box-shadow:0 0 0 1px var(--anatomy-mid);--anatomy-paper:var(--anatomy-card)}
.iso-plate-corners{position:absolute;inset:18px 20px;pointer-events:none}
.iso-plate-corner{position:absolute;color:var(--anatomy-muted);font-family:var(--anatomy-mono);font-size:10.5px;line-height:1;letter-spacing:.04em;white-space:nowrap}
.iso-plate-corner[data-corner="fig"]{top:0;left:0;color:var(--anatomy-text)}
.iso-plate-corner[data-corner="title"]{top:0;right:0;text-transform:uppercase;letter-spacing:.1em}
.iso-plate-corner[data-corner="hint"]{bottom:0;left:0;text-transform:uppercase;letter-spacing:.1em}
.iso-plate-corner[data-corner="readout"]{right:0;bottom:0;color:var(--anatomy-text);font-variant-numeric:tabular-nums}
.iso-plate .iso-svg{margin:0 auto}
.iso-legend{display:grid;gap:8px;margin-top:12px;color:var(--anatomy-muted);font-size:13px;line-height:1.55}
.iso-keys{display:flex;flex-wrap:wrap;gap:6px 18px}
.iso-key{display:inline-flex;align-items:center;gap:7px}
.iso-swatch{width:16px;height:10px;flex:none;overflow:visible}
.iso-swatch path{fill:none;stroke:var(--anatomy-hi);stroke-width:1;vector-effect:non-scaling-stroke;stroke-linejoin:round;stroke-linecap:round}
.iso-swatch[data-mark="raised"] path,.iso-swatch[data-mark="flat"] path{stroke:var(--anatomy-mid)}
.iso-swatch[data-mark="lit"] path{stroke:var(--anatomy-lit)}
.iso-swatch[data-mark="dim"] path{stroke:var(--anatomy-lo)}
.iso-swatch[data-mark="dotted"] path{stroke-dasharray:.01 3;stroke-width:1.4}
.iso-swatch[data-mark="dashed"] path{stroke-dasharray:3 2.5}
.iso-swatch[data-mark="red"] path{stroke:var(--anatomy-red)}
.iso-swatch[data-mark="green"] path{stroke:var(--anatomy-green)}
.iso-swatch[data-mark="blue"] path{stroke:var(--anatomy-blue)}
.iso-swatch-crease{stroke:var(--anatomy-lo)!important}
@media (max-width:560px){.iso-plate{padding:48px 12px 70px}.iso-plate-corner[data-corner="hint"]{bottom:18px}}
@media (prefers-reduced-motion:reduce){.iso-line[data-flow],.iso-dots circle[data-pulse]{animation:none}}
`;

// One small pure model for the 6 kW hybrid inverter figure. Every number the page shows comes from here.
const SPEC = {
  PV_PEAK: 9.0,      // kWp of the PV string at full sun (DC oversizing 1.5 : 1)
  INV_AC: 6.0,       // kW, rated AC output of the inverter bridge
  V_BAT: 51.2,       // V, LFP battery nominal voltage
  I_BMS: 100,        // A, BMS charge / discharge current limit (the last protection)
  I_CHG_SET: 90,     // A, max charge current set in the inverter: about 0.5C for 200 Ah, kept below the BMS limit
  I_DIS_SET: 90,     // A, max discharge current set in the inverter, kept below the BMS limit
  CAP_AH: 200,       // Ah, battery capacity (10.24 kWh)
  V_GRID: 230,       // V, single-phase grid
  I_GRID_MAX: 50,    // A, maximum current through the grid port
  SOC_MIN: 0.10,     // battery is not discharged below this
  LOAD_MAX: 20,      // kW, range of the home-load control
  TIME_X: 60,        // the figure's clock runs 60 times faster than real time (SOC only)
  RESET_S: 3,        // s the cause must stay cleared before a trip resets
};

// Power split for one instant. kW everywhere, amps derived at the end.
function split({ sun, load, grid }, { soc, tripped }) {
  const S = SPEC;
  const pChgMax = (S.V_BAT * S.I_CHG_SET) / 1000;   // the inverter's charge setting governs; the BMS is only the backstop
  const pDisMax = (S.V_BAT * S.I_DIS_SET) / 1000;
  const pvAvail = Math.max(0, sun) * S.PV_PEAK;
  const r = { pvAvail, pv: 0, toLoad: 0, batChg: 0, batDis: 0, gridIn: 0, gridOut: 0, served: 0, unserved: 0, curtailed: 0, invAc: 0 };
  if (tripped) {
    // AC side open: the MPPT may still charge the battery on the DC side.
    r.batChg = soc < 1 ? Math.min(pvAvail, pChgMax) : 0;
    r.pv = r.batChg;
    r.curtailed = pvAvail - r.pv;
  } else {
    const pvToLoad = Math.min(pvAvail, load, S.INV_AC);
    let surplus = pvAvail - pvToLoad;
    let deficit = load - pvToLoad;
    const batChg = soc < 1 ? Math.min(surplus, pChgMax) : 0;
    surplus -= batChg;
    const batDis = batChg > 0 || soc <= S.SOC_MIN ? 0 : Math.min(deficit, pDisMax, S.INV_AC - pvToLoad);
    deficit -= batDis;
    const gridOut = grid ? Math.max(0, Math.min(surplus, S.INV_AC - pvToLoad - batDis)) : 0;
    surplus -= gridOut;
    Object.assign(r, {
      pv: pvAvail - surplus, toLoad: pvToLoad, batChg, batDis, gridOut,
      gridIn: grid ? deficit : 0, unserved: grid ? 0 : deficit, curtailed: surplus,
      served: grid ? load : load - deficit, invAc: pvToLoad + batDis + gridOut,
    });
  }
  r.batA = ((r.batChg - r.batDis) * 1000) / S.V_BAT;          // + charging, - discharging
  r.gridA = ((r.gridIn - r.gridOut) * 1000) / S.V_GRID;        // + importing, - exporting
  r.batCapped = r.batChg > 0 && r.batChg >= pChgMax - 1e-6;
  r.invCapped = r.invAc >= S.INV_AC - 1e-6;
  return r;
}

// Why the inverter would trip with these inputs (null when all is within limits).
function tripCause(inputs, soc) {
  const r = split(inputs, { soc, tripped: false });
  if (inputs.grid && r.gridA > SPEC.I_GRID_MAX + 1e-9) return "grid";
  if (!inputs.grid && r.unserved > 0.01) return soc <= SPEC.SOC_MIN + 1e-9 ? "lowbat" : inputs.load > SPEC.INV_AC ? "overload" : "batlimit";
  return null;
}

// Advance the state by dt real seconds.
function step(inputs, state, dt) {
  const S = SPEC;
  const next = { ...state };
  const cause = tripCause(inputs, state.soc);
  if (!state.tripped && cause) { next.tripped = cause; next.clear = 0; }
  else if (state.tripped) {
    if (cause) next.tripped = cause;   // show the cause that holds now (e.g. a load rising past the battery limit and then past 6 kW)
    next.clear = cause ? 0 : state.clear + dt;
    if (next.clear >= S.RESET_S) { next.tripped = null; next.clear = 0; }
  }
  const r = split(inputs, { soc: next.soc, tripped: !!next.tripped });
  const kwh = (S.V_BAT * S.CAP_AH) / 1000;
  next.soc = Math.min(1, Math.max(S.SOC_MIN, next.soc + ((r.batChg - r.batDis) / kwh) * ((dt * S.TIME_X) / 3600)));
  return { state: next, r };
}

const DATA = {"P":{"origin":[320,249.19372448467857],"scale":1.0190639162900172,"azimuth":52,"elevation":34},"FLOWS":[{"id":"pv1","kind":"pv","q":"pv"},{"id":"pv2","kind":"pv","q":"pv"},{"id":"pvi","kind":"pv","q":"pv"},{"id":"dcb","kind":"ac","q":"invAc"},{"id":"dcdc","kind":"bat","q":"batNet"},{"id":"bati","kind":"bat","q":"batNet"},{"id":"ac1","kind":"ac","q":"invAc"},{"id":"acb1","kind":"ac","q":"invAc"},{"id":"acb2","kind":"ac","q":"served"},{"id":"gbr","kind":"grid","q":"gridNet"},{"id":"gwl","kind":"grid","q":"gridNet"},{"id":"lbr","kind":"ac","q":"served"},{"id":"lwl","kind":"ac","q":"served"},{"id":"batx","kind":"bat","q":"batNet"},{"id":"gridx","kind":"grid","q":"gridNet"},{"id":"gridin","kind":"grid","q":"gridNet"},{"id":"loadx","kind":"ac","q":"served"}],"BAT_DIAL":{"x":-112,"y":41,"z":26,"r":14,"from":-2.356194490192345,"span":4.71238898038469,"min":-150,"max":150},"GRID_DIAL":{"x":122,"y":-64,"z":34,"r":15,"from":-2.356194490192345,"span":4.71238898038469,"min":0,"max":60},"SWITCH":{"x":160,"y":-62,"z":37},"KNOB":{"x":168,"y":38,"z":25.2,"r":9,"h":5},"LAMPS":[[106,18],[119,18],[132,18],[145,18]]};
// live behaviour for the hybrid inverter figure; numbers come from split()/step() above
const P = DATA.P;
const $ = (s) => document.querySelector(s);
const svg = $(".iso-stage svg");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const ui = {
  sun: $("#sun"), sunOut: $("#sun-out"), load: $("#load"), loadOut: $("#load-out"), grid: $("#grid"), tour: $("#tour"),
  readout: $("[data-readout]"), live: $("[data-live]"),
  m: { pv: $('[data-m="pv"]'), bat: $('[data-m="bat"]'), grid: $('[data-m="grid"]'), load: $('[data-m="load"]') },
  mm: { bat: $('[data-mm="bat"]'), grid: $('[data-mm="grid"]') },
};
const flows = DATA.FLOWS.map((f) => ({ ...f, el: svg.querySelector(`[data-flow="${f.id}"]`), off: 0, shown: false }));
const part = (name) => svg.querySelector(`[data-part="${name}"]`);
const el = {
  sun: part("sun"), beam: part("beam"), batNeedle: part("bat-needle"), gridNeedle: part("grid-needle"), knob: part("knob"), handle: part("handle"),
  trip: part("trip"), tripGlow: part("trip-glow"), tourLine: document.querySelector("[data-tourline]"), run: part("run"), gridLcd: part("grid-lcd"), lcd1: svg.querySelector('[data-lcd="1"]'), lcd2: svg.querySelector('[data-lcd="2"]'),
  relayGrid: svg.querySelector('[data-relay="grid"]'), relayLoad: svg.querySelector('[data-relay="load"]'),
  soc: [...svg.querySelectorAll("[data-soc]")], bulbs: [...svg.querySelectorAll("[data-bulb]")],
};
const U = (t) => t.replace(/([+−-]?\d+(?:\.\d+)?\s?(?:kWp|kWh|kW|Ah|A|V|%))/g, "\u2066$1\u2069");
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const setOn = (node, on) => { if (!node) return; if (on) node.setAttribute("data-on", ""); else node.removeAttribute("data-on"); };

// inputs the reader sets, and the eased values the model sees
const want = { sun: 0.8, load: 2, grid: true };
const seen = { sun: 0.8, load: 2 };
let state = { soc: 0.55, tripped: null, clear: 0 };
let r = split({ ...seen, grid: want.grid }, state);
const gauge = { bat: { x: 0, v: 0 }, grid: { x: 0, v: 0 }, knob: { x: 2, v: 0 }, handle: { x: 0, v: 0 } };

const TOUR = [
  { sun: 0.75, load: 1.5, grid: true, t: 6, say: "Morning: PV supplies the house and the surplus charges the battery" },
  { sun: 1.0, load: 0.6, grid: true, t: 7, say: "Noon: charging at the set limit of 90 A and the rest is exported" },
  { sun: 0.3, load: 5, grid: true, t: 6, say: "Clouds and a bigger load: the battery helps the PV" },
  { sun: 0, load: 4, grid: false, t: 6, say: "Night with a grid outage: the battery alone supplies the house" },
  { sun: 0, load: 8, grid: false, t: 6, say: "8 kW load, above the 6 kW inverter rating: trip" },
  { sun: 0, load: 2.5, grid: true, t: 5, say: "The grid is back and the load is lighter" },
  { sun: 0, load: 19, grid: true, t: 6, say: "19 kW load: grid current goes above 50 A, so the inverter trips" },
  { sun: 0.5, load: 3, grid: true, t: 6, say: "Cause cleared, running again" },
];
let touring = !still.matches, tourClock = 0, tourIndex = -1, idleTimer = 0;

function applyTour(dt) {
  tourClock += dt;
  let t = tourClock % TOUR.reduce((s, x) => s + x.t, 0), i = 0;
  while (t > TOUR[i].t) { t -= TOUR[i].t; i++; }
  if (i !== tourIndex) {
    tourIndex = i;
    const s = TOUR[i];
    want.sun = s.sun; want.load = s.load; want.grid = s.grid;
    el.tourLine.textContent = U("Tour: " + s.say);
    syncControls();
  }
}
function syncControls() {
  ui.sun.value = String(Math.round(want.sun * 100));
  ui.load.value = String(want.load);
  ui.sunOut.textContent = `${Math.round(want.sun * 100)}%`;
  ui.loadOut.textContent = `${want.load.toFixed(1)} kW`;
  ui.grid.setAttribute("aria-pressed", String(want.grid));
  ui.grid.textContent = want.grid ? "Grid: connected" : "Grid: outage";
  ui.tour.setAttribute("aria-pressed", String(touring));
  ui.tour.textContent = touring ? "Auto tour: on" : "Auto tour: off";
}
function takeOver() {
  touring = false;
  el.tourLine.textContent = "";
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { if (!still.matches) { touring = true; tourClock = 0; tourIndex = -1; syncControls(); run(); } }, 25000);
  syncControls();
  run();
}
ui.sun.addEventListener("input", () => { want.sun = Number(ui.sun.value) / 100; takeOver(); });
ui.load.addEventListener("input", () => { want.load = Number(ui.load.value); takeOver(); });
ui.grid.addEventListener("click", () => { want.grid = !want.grid; takeOver(); });
ui.tour.addEventListener("click", () => {
  if (touring) { touring = false; clearTimeout(idleTimer); el.tourLine.textContent = ""; }
  else { touring = true; tourClock = 0; tourIndex = -1; }
  syncControls(); run();
});

// ---------- drawing ----------
const dialAt = (d, value) => d.from + ((clamp(value, d.min, d.max) - d.min) / (d.max - d.min)) * d.span;
function needle(d, value, len, tail) {
  const a = dialAt(d, value), sx = Math.sin(a), sy = -Math.cos(a);
  return lineOnTop([d.x - sx * tail, d.y - sy * tail], [d.x + sx * len, d.y + sy * len], d.z + 3.2, P);
}
function handlePaths(angle) {
  const { x, y, z } = DATA.SWITCH, c = Math.cos(angle), s = Math.sin(angle);
  const rot = (u, v) => [x + u * c - v * s, y + u * s + v * c];
  const bar = [[-2.4, -12], [2.4, -12], [2.4, 6], [-2.4, 6]].map(([u, v]) => rot(u, v));
  const tip = [[-1, -11], [1, -11], [1, -7], [-1, -7]].map(([u, v]) => rot(u, v));
  return solidSvg(extrude(bar, z, 4, P), { tone: "hi", crease: "lo" }) + `<path class="iso-line" data-tone="lit" d="${onTop(tip, z + 4, P, true)}"/>`;
}
function knobPath(load) {
  const K = DATA.KNOB, a = (-3 * Math.PI) / 4 + (clamp(load, 0, SPEC.LOAD_MAX) / SPEC.LOAD_MAX) * ((3 * Math.PI) / 2);
  const sx = Math.sin(a), sy = -Math.cos(a);
  return lineOnTop([K.x + sx * 2, K.y + sy * 2], [K.x + sx * (K.r - 0.6), K.y + sy * (K.r - 0.6)], K.z + K.h, P);
}
const fmt = (v, d = 1) => (Math.abs(v) < 0.05 && d > 0 ? 0 : v).toFixed(d);
const signed = (v) => (v > 0.5 ? "+" : v < -0.5 ? "−" : "") + Math.abs(v).toFixed(0);

function phaseOf() { const p = phaseRaw(); p.text = U(p.text); return p; }
function phaseRaw() {
  if (state.tripped === "grid") return { text: "Trip: grid current above 50 A", alarm: true };
  if (state.tripped === "overload") return { text: "Trip: load above 6 kW", alarm: true };
  if (state.tripped === "lowbat") return { text: "Trip: battery at its low limit", alarm: true };
  if (state.tripped === "batlimit") return { text: "Trip: discharge current above the set limit of 90 A", alarm: true };
  if (r.batCapped) return { text: "Charging at the set limit of 90 A" };
  if (r.batChg > 0.05 && r.gridOut > 0.05) return { text: "Charging the battery and exporting the surplus" };
  if (r.batChg > 0.05) return { text: "The surplus charges the battery" };
  if (r.gridOut > 0.05) return { text: "Battery full: exporting the surplus" };
  if (r.batDis > 0.05 && r.gridIn > 0.05) return { text: "Battery and grid supply the house" };
  if (r.batDis > 0.05) return { text: "The battery supplies the house" };
  if (r.gridIn > 0.05) return { text: "The grid supplies the house" };
  if (r.toLoad > 0.05) return { text: "PV supplies the house" };
  return { text: "No load" };
}
let lastPhase = "", textClock = 1;
function writeText(force) {
  const phase = phaseOf();
  if (phase.text !== ui.readout.textContent) ui.readout.textContent = phase.text;
  if (phase.alarm) ui.readout.setAttribute("data-alarm", ""); else ui.readout.removeAttribute("data-alarm");
  if (phase.text !== lastPhase) { lastPhase = phase.text; ui.live.textContent = phase.text; }
  if (!force && textClock < 0.1) return;
  textClock = 0;
  const soc = Math.round(state.soc * 100);
  ui.m.pv.innerHTML = `${fmt(r.pv)} <small>kW</small>`;
  ui.m.bat.innerHTML = `${signed(r.batA)} <small>A</small> · ${soc}<small>% SOC</small>`;
  ui.m.grid.innerHTML = `${signed(r.gridA)} <small>A</small>`;
  ui.m.load.innerHTML = `${fmt(r.served)} <small>kW</small>`;
  if (r.batCapped) ui.mm.bat.setAttribute("data-alarm", ""); else ui.mm.bat.removeAttribute("data-alarm");
  if (state.tripped === "grid") ui.mm.grid.setAttribute("data-alarm", ""); else ui.mm.grid.removeAttribute("data-alarm");
  el.lcd1.textContent = `PV ${fmt(r.pv)}kW  LOAD ${fmt(r.served)}kW`;
  el.lcd2.textContent = state.tripped ? "FAULT  OUTPUT OFF" : `BAT ${soc}% ${signed(r.batA)}A  GRID ${signed(r.gridA)}A`;
  el.gridLcd.textContent = `${Math.abs(r.gridA).toFixed(0)}A`;
}

function draw(dt, calm) {
  const q = { pv: r.pv, invAc: r.invAc, served: r.served, batNet: r.batChg - r.batDis, gridNet: r.gridIn - r.gridOut };
  for (const f of flows) {
    const v = q[f.q] || 0, on = Math.abs(v) > 0.02;
    if (on !== f.shown) { f.el.style.opacity = on ? "1" : "0"; f.shown = on; }
    if (on && !calm) { f.off -= Math.sign(v) * (7 + 5 * Math.abs(v)) * dt; f.el.style.strokeDashoffset = (f.off % 64).toFixed(2); }
  }
  el.sun.style.opacity = (0.75 * seen.sun).toFixed(3);
  el.beam.style.opacity = (0.42 * seen.sun).toFixed(3);
  el.batNeedle.setAttribute("d", needle(DATA.BAT_DIAL, gauge.bat.x, DATA.BAT_DIAL.r - 3, 2.6));
  el.gridNeedle.setAttribute("d", needle(DATA.GRID_DIAL, gauge.grid.x, DATA.GRID_DIAL.r - 3, 2.6));
  el.knob.setAttribute("d", knobPath(gauge.knob.x));
  el.handle.innerHTML = handlePaths(gauge.handle.x);
  setOn(el.trip, !!state.tripped);
  setOn(el.tripGlow, !!state.tripped);
  setOn(el.run, !state.tripped);
  setOn(el.relayGrid, !state.tripped && want.grid);
  setOn(el.relayLoad, !state.tripped);
  const lit = Math.ceil(state.soc * 10 - 0.001);
  el.soc.forEach((led, i) => {
    setOn(led, i < lit);
    if (i === lit - 1 && r.batChg > 0.05 && !calm) led.setAttribute("data-blink", ""); else led.removeAttribute("data-blink");
  });
  el.bulbs.forEach((b, i) => {
    const glow = clamp(r.served / 5 - i, 0, 1);
    b.style.fill = glow > 0 ? `color-mix(in srgb, var(--sx-amber-soft) ${Math.round(glow * 100)}%, #f1f1ee)` : "";
  });
}

// critically damped settle, as in the kit's motion notes
function settleTo(s, target, dt, seconds, calm) {
  if (calm) { s.x = target; s.v = 0; return; }
  const w = 1 / seconds;
  for (let i = 0; i < 4; i++) { const h = dt / 4; s.v += (w * w * (target - s.x) - 2 * w * s.v) * h; s.x += s.v * h; }
}

let frame = 0, last = 0, visible = false;
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
  last = now;
  const calm = still.matches;
  if (touring) applyTour(dt);
  const ease = calm ? 1 : 1 - Math.exp(-dt / 0.5);
  seen.sun += (want.sun - seen.sun) * ease;
  seen.load += (want.load - seen.load) * ease;
  const out = step({ sun: seen.sun, load: seen.load, grid: want.grid }, state, dt);
  state = out.state; r = out.r;
  settleTo(gauge.bat, clamp(r.batA, -SPEC.I_BMS, SPEC.I_BMS), dt, 0.18, calm);
  settleTo(gauge.grid, Math.min(Math.abs(r.gridA), 62), dt, 0.18, calm);
  settleTo(gauge.knob, want.load, dt, 0.15, calm);
  settleTo(gauge.handle, want.grid ? 0 : Math.PI / 2, dt, 0.12, calm);
  textClock += dt;
  draw(dt, calm);
  writeText(false);
  frame = visible ? requestAnimationFrame(tick) : 0;
}
function run() { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } }
new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe($(".iso-stage"));
still.addEventListener?.("change", () => { if (still.matches) { touring = false; syncControls(); } });
syncControls();
gauge.handle.x = want.grid ? 0 : Math.PI / 2;
draw(0, true);
writeText(true);
