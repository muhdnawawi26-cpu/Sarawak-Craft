// A form row: label, the input passed as children, and an error message under it.
export default function Field({ label, name, error, children }) {
  return (
    <div>
      <label htmlFor={name} className="label">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${name}-error`} className="mt-1 text-xs text-maroon">
          {error}
        </p>
      )}
    </div>
  );
}

// Props every text input needs so the error is linked to it for screen readers.
export function inputProps(name, form, errors, onChange) {
  return {
    id: name,
    name,
    value: form[name] ?? '',
    onChange,
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `${name}-error` : undefined,
    className: `input ${errors[name] ? 'border-maroon' : ''}`,
  };
}
