import { useTranslation } from 'react-i18next';
import { MIXES, SAND, UNITS, batchFor, batchFrom, mixById, toKg } from '../../lib/building/mixes';
import { COAT_MM, wall } from '../../lib/building/works';
import { Batch, Choice, Num, Pick, Tiles } from './fields';

const BRICK_MORTAR = wall({ length: 1, height: 1, brick: 'perforated', waste: 0 });

/** Mezclas en los dos sentidos: qué sale con lo que tengo y qué necesito para una cantidad. */
const MixCalc = ({ v, set, f }) => {
  const { t } = useTranslation();
  const b = (key, o) => t(`building.${key}`, o);
  const mix = mixById(v.mix);
  const ids = Object.keys(mix.parts);
  const have = Object.fromEntries(ids.map((id) => [id, v.have[id]?.amount ? toKg(id, v.have[id].amount, v.have[id].unit, v.sand) : 0]));
  const batch = v.mode === 'have'
    ? batchFrom({ mix: v.mix, have, sand: v.sand })
    : v.litres ? batchFor({ mix: v.mix, litres: v.litres * (v.litresUnit === 'm3' ? 1000 : 1), sand: v.sand }) : null;
  const setHave = (id, patch) => set({ have: { ...v.have, [id]: { unit: 'kg', ...v.have[id], ...patch } } });
  const units = UNITS.map((u) => [u, b(`units.${u}`)]);
  const missing = batch?.known ? ids.filter((id) => !batch.known.includes(id)) : [];

  return (
    <>
      <Choice label={b('mix.mode')} value={v.mode} options={[['have', b('mix.have')], ['need', b('mix.need')]]} onChange={(mode) => set({ mode })} />
      <div className="bd-fields">
        <Pick label={b('mix.recipe')} value={v.mix} options={MIXES.map((m) => [m.id, b(`mixes.${m.id}.name`)])} onChange={(id) => set({ mix: id })} hint={b(`mixes.${v.mix}.use`)} />
        <Pick label={b('mix.sand')} value={v.sand} options={Object.keys(SAND).map((id) => [id, b(`mix.sands.${id}`)])} onChange={(sand) => set({ sand })} hint={b('mix.sandHint')} />
      </div>
      {v.mode === 'have' ? (
        <>
          <p className="bd-lead">{b('mix.haveText')}</p>
          <div className="bd-fields">
            {ids.map((id) => (
              <Num key={id} label={b(`materials.${id}`)} value={v.have[id]?.amount} onChange={(amount) => setHave(id, { amount })}>
                <select aria-label={b('mix.unitOf', { name: b(`materials.${id}`) })} value={v.have[id]?.unit || 'kg'} onChange={(e) => setHave(id, { unit: e.target.value })}>
                  {units.map(([u, text]) => <option key={u} value={u}>{text}</option>)}
                </select>
              </Num>
            ))}
          </div>
        </>
      ) : (
        <div className="bd-fields">
          <Num label={b('mix.amount')} value={v.litres} onChange={(litres) => set({ litres })}>
            <select aria-label={b('mix.amountUnit')} value={v.litresUnit} onChange={(e) => set({ litresUnit: e.target.value })}><option value="l">{b('units.l')}</option><option value="m3">m³</option></select>
          </Num>
        </div>
      )}
      <div aria-live="polite" className="bd-result">
        {!batch ? <p>{b('mix.empty')}</p> : (
          <>
            <Tiles items={[
              [b(`mix.out.${mix.kind}`), batch.litres >= 1000 ? `${f.num(batch.litres / 1000)} m³` : f.litres(batch.litres), b('mix.outKg', { kg: f.kg(batch.kg) })],
              mix.kind === 'mortar'
                ? [b('mix.bricks'), f.int(batch.litres / (BRICK_MORTAR.mortarM2 / BRICK_MORTAR.perM2)), b('mix.bricksNote')]
                : [b('mix.slab'), `${f.num(batch.litres / 100)} m²`, b('mix.slabNote')],
              mix.kind === 'mortar' && [b('mix.render'), `${f.num(batch.litres / COAT_MM)} m²`, b('mix.renderNote')],
            ]} />
            <Batch batch={batch} f={f} left={batch.left} missing={missing} />
            {batch.known?.length > 1 && <p className="bd-note">{b('mix.limit', { name: b(`materials.${batch.limit}`).toLowerCase() })}</p>}
            <p className="bd-note">{b('mix.note')}</p>
          </>
        )}
      </div>
    </>
  );
};

export default MixCalc;
