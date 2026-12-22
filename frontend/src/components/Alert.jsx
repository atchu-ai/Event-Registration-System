export default function Alert({ msg, onClose }) {
  if (!msg) return null;
  return (
    <div className={`alert alert-${msg.type} alert-dismissible`} role="alert">
      {msg.text}
      {onClose && <button type="button" className="btn-close" onClick={onClose} />}
    </div>
  );
}
