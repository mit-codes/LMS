import { createPortal } from 'react-dom';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

function ConfirmDialog({
  open,
  onOpenChange,
  title = 'Are you sure?',
  description = 'This action cannot be undone.',
  confirmLabel = 'Delete',
  variant = 'destructive',
  icon: Icon = AlertTriangle,
  onConfirm,
  loading = false,
}) {
  if (!open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
      onClick={() => onOpenChange(false)}
    >
      <div
        className="bg-white rounded-2xl w-full max-w-sm mx-4 shadow-modal"
        onClick={e => e.stopPropagation()}
      >
        <div className="p-6 text-center">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 ${
            variant === 'destructive' ? 'bg-red-100' : 'bg-amber-100'
          }`}>
            <Icon className={`w-6 h-6 ${
              variant === 'destructive' ? 'text-red-600' : 'text-amber-600'
            }`} />
          </div>
          <h3 className="text-lg font-bold mb-2">{title}</h3>
          <p className="text-sm text-muted-foreground mb-6">{description}</p>
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              className={`flex-1 ${
                variant === 'destructive'
                  ? 'bg-red-600 hover:bg-red-700 text-white'
                  : ''
              }`}
              onClick={onConfirm}
              disabled={loading}
            >
              {loading ? 'Processing...' : confirmLabel}
            </Button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

export { ConfirmDialog };
