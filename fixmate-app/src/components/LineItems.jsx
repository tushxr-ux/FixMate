import { Card } from '@astryxdesign/core/Card';
import { Divider } from '@astryxdesign/core/Divider';
import { Text } from '@astryxdesign/core/Text';
import { fmt } from '../store';

export default function LineItems({ visitingFee, parts = [], labour = 0, addOns = [], total }) {
  const computedTotal =
    total ??
    (visitingFee +
      parts.reduce((s, p) => s + p.cost, 0) +
      labour +
      addOns.reduce((s, a) => s + a.cost, 0));

  return (
    <Card padding={4} elevation="low" style={{ marginBottom: 16 }}>
      <div>
        <div className="line-item" style={{ paddingTop: 4 }}>
          <div className="li-label">
            <strong>Visiting fee</strong>
            <span>Diagnosis on arrival</span>
          </div>
          <div className="li-value">
            <Text weight="semibold" hasTabularNumbers>{fmt(visitingFee)}</Text>
          </div>
        </div>

        {parts.map((p, i) => (
          <div className="line-item" key={i}>
            <div className="li-label">
              <strong>{p.name}</strong>
              <span>Parts</span>
            </div>
            <div className="li-value">
              <Text weight="semibold" hasTabularNumbers>{fmt(p.cost)}</Text>
            </div>
          </div>
        ))}

        {labour > 0 && (
          <div className="line-item">
            <div className="li-label"><strong>Labour</strong></div>
            <div className="li-value">
              <Text weight="semibold" hasTabularNumbers>{fmt(labour)}</Text>
            </div>
          </div>
        )}

        {addOns.map((a, i) => (
          <div className="line-item" key={i}>
            <div className="li-label">
              <strong>{a.name}</strong>
              <span>Add-on{a.note ? ` · ${a.note}` : ''}</span>
            </div>
            <div className="li-value">
              <Text weight="semibold" hasTabularNumbers>+{fmt(a.cost)}</Text>
            </div>
          </div>
        ))}
      </div>

      <Divider variant="strong" />

      <div className="total-row" style={{ borderTop: 'none', paddingTop: 12, paddingBottom: 0 }}>
        <span>Total</span>
        <Text weight="bold" size="lg" hasTabularNumbers>{fmt(computedTotal)}</Text>
      </div>
    </Card>
  );
}
