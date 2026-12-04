import { useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@astryxdesign/core/Button';
import { Heading } from '@astryxdesign/core/Heading';

export default function TopBar({ title, back, backTo, right, onBack }) {
  const navigate = useNavigate();
  const handleBack = onBack || (() => (backTo ? navigate(backTo) : navigate(-1)));

  return (
    <div className="topbar">
      {back !== false && (
        <Button
          label="Go back"
          isIconOnly
          variant="secondary"
          size="sm"
          icon={<ArrowLeft size={18} />}
          onClick={handleBack}
        />
      )}
      <Heading level={2} style={{ flex: 1, minWidth: 0, fontSize: 17, margin: 0 }}>
        {title}
      </Heading>
      {right && <div className="topbar-right">{right}</div>}
    </div>
  );
}
