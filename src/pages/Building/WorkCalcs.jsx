import { useTranslation } from 'react-i18next';
import { MIXES, batchFor } from '../../lib/building/mixes';
import { BRICKS, concrete, render, stairs, tiles, wall } from '../../lib/building/works';
import { METALS, PROCESSES, weld } from '../../lib/building/welding';
import { Batch, Choice, Num, Pick, Tiles } from './fields';

const useB = () => { const { t } = useTranslation(); return (key, o) => t(`building.${key}`, o); };
const mixOptions = (b, kind) => MIXES.filter((m) => m.kind === kind).map((m) => [m.id, b(`mixes.${m.id}.name`)]);
const volume = (f, litres) => (litres >= 1000 ? `${f.num(litres / 1000)} m³` : f.litres(litres));
const Result = ({ ok, children }) => { const b = useB(); return <div aria-live="polite" className="bd-result">{ok ? children : <p>{b('missing')}</p>}</div>; };

export const WallCalc = ({ v, set, f }) => {
  const b = useB();
  const brick = v.brick === 'custom' ? { l: v.l, h: v.h, t: v.t } : v.brick;
  const r = wall({ ...v, brick, joint: (v.joint ?? 0) / 10, waste: (v.waste ?? 0) / 100 });
  return (
    <>
      <div className="bd-fields">
        <Num label={b('wall.length')} unit="m" value={v.length} onChange={(length) => set({ length })} />
        <Num label={b('wall.height')} unit="m" value={v.height} onChange={(height) => set({ height })} />
        <Num label={b('wall.openings')} unit="m²" value={v.openings} onChange={(openings) => set({ openings })} hint={b('wall.openingsHint')} />
        <Pick label={b('wall.brick')} value={v.brick} options={[...BRICKS.map((x) => x.id), 'custom'].map((id) => [id, b(`wall.bricks.${id}`)])} onChange={(id) => set({ brick: id })} />
        {v.brick === 'custom' && ['l', 'h', 't'].map((k) => <Num key={k} label={b(`wall.size.${k}`)} unit="cm" value={v[k]} onChange={(n) => set({ [k]: n })} />)}
        <Num label={b('wall.joint')} unit="mm" value={v.joint} onChange={(joint) => set({ joint })} />
        <Num label={b('wall.waste')} unit="%" value={v.waste} onChange={(waste) => set({ waste })} hint={b('wall.wasteHint')} />
        <Pick label={b('wall.mix')} value={v.mix} options={mixOptions(b, 'mortar')} onChange={(mix) => set({ mix })} />
      </div>
      <Result ok={r}>
        {r && (
          <>
            <Tiles items={[
              [b('wall.count'), f.int(r.bricks), b('wall.perM2', { n: f.num(r.perM2) })],
              [b('wall.mortar'), volume(f, r.mortar), b('wall.mortarM2', { n: f.num(r.mortarM2) })],
              [b('wall.area'), `${f.num(r.area)} m²`, b('wall.courses', { count: r.courses })],
            ]} />
            <Batch batch={batchFor({ mix: v.mix, litres: r.mortar })} f={f} />
            {v.height > 1 && <p className="bd-alert">{b('wall.tall')}</p>}
          </>
        )}
      </Result>
    </>
  );
};

export const ConcreteCalc = ({ v, set, f }) => {
  const b = useB();
  const posts = v.shape === 'posts';
  const r = concrete({ ...v, base: v.shape === 'slab' ? v.base : 0 });
  return (
    <>
      <Choice label={b('concrete.shape')} value={v.shape} options={['slab', 'trench', 'posts'].map((id) => [id, b(`concrete.shapes.${id}`)])} onChange={(shape) => set({ shape, depth: { slab: 10, trench: 40, posts: 50 }[shape], ...(shape !== 'posts' && { width: shape === 'slab' ? 3 : 0.4 }) })} />
      <div className="bd-fields" key={v.shape}>
        {posts ? (
          <>
            <Num label={b('concrete.count')} value={v.count} onChange={(count) => set({ count })} />
            <Num label={b('concrete.diameter')} unit="cm" value={v.diameter} onChange={(diameter) => set({ diameter })} />
          </>
        ) : (
          <>
            <Num label={b('concrete.length')} unit="m" value={v.length} onChange={(length) => set({ length })} />
            <Num label={b('concrete.width')} unit="m" value={v.width} onChange={(width) => set({ width })} />
          </>
        )}
        <Num label={b(v.shape === 'slab' ? 'concrete.thick' : 'concrete.depth')} unit="cm" value={v.depth} onChange={(depth) => set({ depth })} hint={v.shape === 'slab' ? b('concrete.thickHint') : null} />
        {v.shape === 'slab' && <Num label={b('concrete.base')} unit="cm" value={v.base} onChange={(base) => set({ base })} />}
        <Pick label={b('concrete.mix')} value={v.mix} options={mixOptions(b, 'concrete')} onChange={(mix) => set({ mix })} />
      </div>
      <Result ok={r}>
        {r && (
          <>
            <Tiles items={[
              [b('concrete.total'), volume(f, r.litres), b('concrete.net', { v: volume(f, r.net) })],
              [b('concrete.dry'), f.int(r.dryBags), b('concrete.dryNote')],
              r.baseM3 > 0 && [b('concrete.gravel'), `${f.num(r.baseM3)} m³`, b('concrete.gravelNote')],
            ]} />
            <Batch batch={batchFor({ mix: v.mix, litres: r.litres })} f={f} />
            {r.litres > 1000 && <p className="bd-alert">{b('concrete.truck')}</p>}
            <p className="bd-note">{b('concrete.note')}</p>
          </>
        )}
      </Result>
    </>
  );
};

export const RenderCalc = ({ v, set, f }) => {
  const b = useB();
  const r = render(v);
  return (
    <>
      <div className="bd-fields">
        <Num label={b('render.area')} unit="m²" value={v.area} onChange={(area) => set({ area })} hint={b('render.areaHint')} />
        <Num label={b('render.thick')} unit="mm" value={v.thick} onChange={(thick) => set({ thick })} hint={b('render.thickHint')} />
        <Pick label={b('render.mix')} value={v.mix} options={mixOptions(b, 'mortar')} onChange={(mix) => set({ mix })} />
      </div>
      <Result ok={r}>
        {r && (
          <>
            <Tiles items={[[b('wall.mortar'), volume(f, r.litres), b('waste10')], [b('render.coats'), f.int(r.coats), b('render.coatsNote')]]} />
            <Batch batch={batchFor({ mix: v.mix, litres: r.litres })} f={f} />
          </>
        )}
      </Result>
    </>
  );
};

export const TilesCalc = ({ v, set, f }) => {
  const b = useB();
  const r = tiles(v);
  return (
    <>
      <div className="bd-fields">
        <Num label={b('tiles.area')} unit="m²" value={v.area} onChange={(area) => set({ area })} />
        <Num label={b('tiles.a')} unit="cm" value={v.a} onChange={(a) => set({ a })} />
        <Num label={b('tiles.b')} unit="cm" value={v.b} onChange={(x) => set({ b: x })} />
        <Num label={b('tiles.thick')} unit="mm" value={v.thick} onChange={(thick) => set({ thick })} />
        <Num label={b('tiles.joint')} unit="mm" value={v.joint} onChange={(joint) => set({ joint })} />
        <Pick label={b('tiles.pattern')} value={v.pattern} options={['straight', 'diagonal'].map((id) => [id, b(`tiles.patterns.${id}`)])} onChange={(pattern) => set({ pattern })} />
      </div>
      <Result ok={r}>
        {r && (
          <>
            <Tiles items={[
              [b('tiles.buy'), `${f.num(r.buy)} m²`, b('tiles.pieces', { count: r.pieces, n: f.int(r.pieces) })],
              [b('tiles.glue'), f.kg(r.glue), b('batch.bags', { count: Math.ceil(r.glue / 25 - 1e-9), n: 25 })],
              [b('tiles.grout'), f.kg(r.grout), b('waste10')],
              [b('tiles.trowel'), `${r.trowel} mm`, b(r.double ? 'tiles.double' : 'tiles.single')],
            ]} />
            <p className="bd-note">{b('tiles.note')}</p>
          </>
        )}
      </Result>
    </>
  );
};

const StairDrawing = ({ r }) => {
  const k = Math.min(460 / (r.steps * r.tread), 190 / (r.steps * r.riser));
  let d = 'M0 0';
  for (let i = 0; i < r.steps; i++) d += `v${-r.riser * k}h${r.tread * k}`;
  const w = r.steps * r.tread * k; const h = r.steps * r.riser * k;
  return <svg className="bd-stairs" viewBox={`-4 ${-h - 4} ${w + 8} ${h + 8}`} style={{ maxWidth: w + 8 }} aria-hidden="true"><path d={`${d}V0Z`} /></svg>;
};

export const StairsCalc = ({ v, set, f }) => {
  const b = useB();
  const r = stairs(v);
  return (
    <>
      <div className="bd-fields">
        <Num label={b('stairs.rise')} unit="cm" value={v.rise} onChange={(rise) => set({ rise })} hint={b('stairs.riseHint')} />
        <Num label={b('stairs.run')} unit="cm" value={v.run} onChange={(run) => set({ run })} hint={b('stairs.runHint')} />
      </div>
      <Result ok={r}>
        {r && (
          <>
            <Tiles items={[
              [b('stairs.steps'), f.int(r.steps)],
              [b('stairs.riser'), `${f.num(r.riser)} cm`],
              r.steps > 1 && [b('stairs.tread'), `${f.num(r.tread)} cm`],
              r.steps > 1 && [b('stairs.length'), `${f.num(r.run / 100)} m`, b('stairs.lengthNote')],
            ]} />
            {r.steps > 1 && <StairDrawing r={r} />}
            <p className={r.fit === 'bad' ? 'bd-alert' : 'bd-note'}>{b(`stairs.fit.${r.fit}`)}</p>
            <p className="bd-note">{b('stairs.note')}</p>
          </>
        )}
      </Result>
    </>
  );
};

export const WeldCalc = ({ v, set, f }) => {
  const b = useB();
  const r = weld(v);
  return (
    <>
      <div className="bd-fields">
        <Pick label={b('weld.process')} value={v.process} options={PROCESSES.map((id) => [id, b(`weld.processes.${id}`)])} onChange={(process) => set({ process })} hint={b(`weld.processHint.${v.process}`)} />
        <Pick label={b('weld.metal')} value={v.metal} options={METALS.map((id) => [id, b(`weld.metals.${id}`)])} onChange={(metal) => set({ metal })} />
        <Pick label={b('weld.joint')} value={v.joint} options={['fillet', 'butt'].map((id) => [id, b(`weld.joints.${id}`)])} onChange={(joint) => set({ joint })} />
        <Num label={b('weld.thick')} unit="mm" value={v.thick} onChange={(thick) => set({ thick })} hint={b('weld.thickHint')} />
        <Num label={b('weld.length')} unit="cm" value={v.length} onChange={(length) => set({ length })} />
      </div>
      <Result ok={r}>
        {r?.blocked && <p className="bd-alert">{b(`weld.notes.${r.blocked}`)}</p>}
        {r && !r.blocked && (
          <>
            <Tiles items={[
              [b(`weld.filler.${v.process}`), `${f.num(r.size)} mm`, r.filler],
              [b('weld.amps'), `${f.int(r.amps[0])}–${f.int(r.amps[1])} A`, b(v.process === 'mag' ? 'weld.ampsMag' : 'weld.ampsStick')],
              r.rods ? [b('weld.rods'), f.int(r.rods), b('weld.rodsNote')] : [b('weld.wire'), f.kg(r.grams / 1000), b('weld.speed', { n: f.num(r.speed) })],
              [b('weld.shade'), `${r.shade}`, b('weld.shadeNote')],
            ]} />
            <p className="bd-note">{b(`weld.polarity.${v.process}`)}</p>
            {r.notes.map((id) => <p key={id} className="bd-alert">{b(`weld.notes.${id}`)}</p>)}
            <p className="bd-note">{b('weld.note')}</p>
          </>
        )}
      </Result>
    </>
  );
};
