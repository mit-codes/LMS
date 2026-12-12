import { useState, useCallback } from 'react';
import { Popover } from '@base-ui/react/popover';
import { cn } from '@/lib/utils';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  format, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, addMonths, subMonths, isSameMonth,
  isSameDay, isToday, parse, isValid,
} from 'date-fns';

const dayLabels = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const monthLabels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fullMonthLabels = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function DatePicker({ className, value, onChange, placeholder, min, max, ...props }) {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState('days'); // 'days' | 'months' | 'years'
  const [anchorDate, setAnchorDate] = useState(() => {
    if (value) {
      const d = parse(value, 'yyyy-MM-dd', new Date());
      return isValid(d) ? d : new Date();
    }
    return new Date();
  });
  const [decadeStart, setDecadeStart] = useState(() => {
    const year = anchorDate.getFullYear();
    return Math.floor(year / 10) * 10;
  });

  const selectedDate = (() => {
    if (!value) return null;
    const d = parse(value, 'yyyy-MM-dd', new Date());
    return isValid(d) ? d : null;
  })();

  const minDate = min ? parse(min, 'yyyy-MM-dd', new Date()) : null;
  const maxDate = max ? parse(max, 'yyyy-MM-dd', new Date()) : null;

  const isDisabled = (day) => {
    if (!isSameMonth(day, anchorDate)) return true;
    if (minDate && day < minDate) return true;
    if (maxDate && day > maxDate) return true;
    return false;
  };

  const days = eachDayOfInterval({
    start: startOfWeek(startOfMonth(anchorDate), { weekStartsOn: 1 }),
    end: endOfWeek(endOfMonth(anchorDate), { weekStartsOn: 1 }),
  });

  const handleOpenChange = useCallback((isOpen) => {
    setOpen(isOpen);
    if (isOpen) {
      setView('days');
      if (value) {
        const d = parse(value, 'yyyy-MM-dd', new Date());
        if (isValid(d)) {
          setAnchorDate(d);
          setDecadeStart(Math.floor(d.getFullYear() / 10) * 10);
        }
      }
    }
  }, [value]);

  const selectDay = useCallback((day) => {
    const str = format(day, 'yyyy-MM-dd');
    onChange?.({ target: { value: str } });
    setOpen(false);
  }, [onChange]);

  const prevMonth = useCallback(() => setAnchorDate((d) => subMonths(d, 1)), []);
  const nextMonth = useCallback(() => setAnchorDate((d) => addMonths(d, 1)), []);

  const selectMonth = useCallback((monthIndex) => {
    setAnchorDate((d) => {
      const updated = new Date(d);
      updated.setMonth(monthIndex);
      return updated;
    });
    setView('days');
  }, []);

  const selectYear = useCallback((year) => {
    setAnchorDate((d) => {
      const updated = new Date(d);
      updated.setFullYear(year);
      return updated;
    });
    setView('months');
  }, []);

  const displayValue = value
    ? format(parse(value, 'yyyy-MM-dd', new Date()), 'MMM d, yyyy')
    : null;

  const currentYear = anchorDate.getFullYear();
  const currentMonth = anchorDate.getMonth();
  const selectedYear = selectedDate?.getFullYear();
  const selectedMonth = selectedDate?.getMonth();

  return (
    <Popover.Root
      open={open}
      onOpenChange={handleOpenChange}
      modal={false}
      {...props}
    >
      <Popover.Trigger
        className={cn(
          'flex h-10 w-full items-center justify-between gap-2 rounded-xl border border-border/60 bg-white px-3.5 py-2 text-sm',
          'transition-all duration-200 ease-apple',
          'focus:outline-none focus:ring-2 focus:ring-primary/15 focus:border-primary/40',
          'disabled:cursor-not-allowed disabled:opacity-50',
          open && 'border-primary/40 ring-2 ring-primary/15',
          !displayValue && 'text-muted-foreground/70',
          className,
        )}
      >
        <span className="flex-1 text-left truncate">
          {displayValue || placeholder || 'Pick a date'}
        </span>
        <CalendarDays className="h-4 w-4 shrink-0 text-muted-foreground/40" />
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Positioner sideOffset={4} align="start">
          <Popover.Popup
            className="z-[9999] w-72 origin-top rounded-xl border border-white/40 bg-white/70 backdrop-blur-xl p-3 shadow-[0_8px_24px_-4px_rgba(5,31,32,0.12),0_16px_48px_-8px_rgba(5,31,32,0.2)] select-popup-enter"
          >
            {/* ===== DAYS VIEW ===== */}
            {view === 'days' && (
              <>
                {/* Month/Year header — click to open month selector */}
                <div className="flex items-center justify-between mb-3">
                  <button
                    type="button"
                    onClick={prevMonth}
                    className="p-1.5 rounded-lg hover:bg-muted/40 transition-colors text-muted-foreground/50 hover:text-foreground"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('months')}
                    className="text-sm font-semibold text-foreground hover:text-primary transition-colors px-2 py-1 rounded-lg hover:bg-muted/40"
                  >
                    {format(anchorDate, 'MMMM yyyy')}
                  </button>
                  <button
                    type="button"
                    onClick={nextMonth}
                    className="p-1.5 rounded-lg hover:bg-muted/40 transition-colors text-muted-foreground/50 hover:text-foreground"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                {/* Day-of-week header */}
                <div className="grid grid-cols-7 mb-1">
                  {dayLabels.map((d) => (
                    <div
                      key={d}
                      className="text-center text-[11px] font-medium text-muted-foreground/40 uppercase tracking-wider py-1"
                    >
                      {d}
                    </div>
                  ))}
                </div>

                {/* Calendar grid */}
                <div className="grid grid-cols-7 gap-0.5">
                  {days.map((day) => {
                    const selected = selectedDate && isSameDay(day, selectedDate);
                    const today = isToday(day);
                    const disabled = isDisabled(day);
                    return (
                      <button
                        key={day.toISOString()}
                        type="button"
                        onClick={() => selectDay(day)}
                        disabled={disabled}
                        className={cn(
                          'relative flex items-center justify-center h-9 w-full rounded-lg text-sm transition-all duration-100',
                          disabled && 'text-muted-foreground/15 cursor-default',
                          !disabled && !selected && 'text-foreground hover:bg-muted/40',
                          selected && 'bg-primary text-white font-semibold shadow-sm',
                          today && !selected && 'ring-1 ring-primary/30',
                        )}
                      >
                        {format(day, 'd')}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {/* ===== MONTHS VIEW ===== */}
            {view === 'months' && (
              <>
                {/* Year header — click to open year selector */}
                <div className="flex items-center justify-between mb-3">
                  <button
                    type="button"
                    onClick={() => setDecadeStart((d) => d - 10)}
                    className="p-1.5 rounded-lg hover:bg-muted/40 transition-colors text-muted-foreground/50 hover:text-foreground"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('years')}
                    className="text-sm font-semibold text-foreground hover:text-primary transition-colors px-2 py-1 rounded-lg hover:bg-muted/40"
                  >
                    {currentYear}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDecadeStart((d) => d + 10)}
                    className="p-1.5 rounded-lg hover:bg-muted/40 transition-colors text-muted-foreground/50 hover:text-foreground"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                {/* Month grid */}
                <div className="grid grid-cols-3 gap-1.5">
                  {fullMonthLabels.map((monthName, idx) => {
                    const isCurrent = idx === currentMonth;
                    const isSelected = selectedYear === currentYear && selectedMonth === idx;
                    return (
                      <button
                        key={monthName}
                        type="button"
                        onClick={() => selectMonth(idx)}
                        className={cn(
                          'h-10 rounded-lg text-sm font-medium transition-all duration-100',
                          isSelected && 'bg-primary text-white font-semibold shadow-sm',
                          !isSelected && isCurrent && 'bg-primary/10 text-primary',
                          !isSelected && !isCurrent && 'text-foreground hover:bg-muted/40',
                        )}
                      >
                        {monthLabels[idx]}
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {/* ===== YEARS VIEW ===== */}
            {view === 'years' && (
              <>
                {/* Decade header */}
                <div className="flex items-center justify-between mb-3">
                  <button
                    type="button"
                    onClick={() => setDecadeStart((d) => d - 10)}
                    className="p-1.5 rounded-lg hover:bg-muted/40 transition-colors text-muted-foreground/50 hover:text-foreground"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="text-sm font-semibold text-foreground">
                    {decadeStart} – {decadeStart + 9}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDecadeStart((d) => d + 10)}
                    className="p-1.5 rounded-lg hover:bg-muted/40 transition-colors text-muted-foreground/50 hover:text-foreground"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                {/* Year grid */}
                <div className="grid grid-cols-3 gap-1.5">
                  {Array.from({ length: 12 }, (_, i) => {
                    const year = decadeStart + i - 1;
                    const isCurrent = year === currentYear;
                    const isSelected = selectedYear === year;
                    const isOutsideDecade = i === 0 || i === 11;
                    return (
                      <button
                        key={year}
                        type="button"
                        onClick={() => selectYear(year)}
                        className={cn(
                          'h-10 rounded-lg text-sm font-medium transition-all duration-100',
                          isSelected && 'bg-primary text-white font-semibold shadow-sm',
                          !isSelected && isCurrent && 'bg-primary/10 text-primary',
                          !isSelected && !isCurrent && 'text-foreground hover:bg-muted/40',
                          isOutsideDecade && 'text-muted-foreground/30',
                        )}
                      >
                        {year}
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

export { DatePicker };
