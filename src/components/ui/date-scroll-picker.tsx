import { useState, useEffect } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";

interface DateScrollPickerProps {
  value?: Date;
  onSelect: (date: Date | undefined) => void;
  minYear?: number;
  maxYear?: number;
}

export const DateScrollPicker = ({ 
  value, 
  onSelect, 
  minYear = 1900, 
  maxYear = new Date().getFullYear() 
}: DateScrollPickerProps) => {
  const [day, setDay] = useState<string>(value ? value.getDate().toString() : "");
  const [month, setMonth] = useState<string>(value ? (value.getMonth() + 1).toString() : "");
  const [year, setYear] = useState<string>(value ? value.getFullYear().toString() : "");

  const months = [
    { value: "1", label: "Januar" },
    { value: "2", label: "Februar" },
    { value: "3", label: "Mars" },
    { value: "4", label: "April" },
    { value: "5", label: "Mai" },
    { value: "6", label: "Juni" },
    { value: "7", label: "Juli" },
    { value: "8", label: "August" },
    { value: "9", label: "September" },
    { value: "10", label: "Oktober" },
    { value: "11", label: "November" },
    { value: "12", label: "Desember" },
  ];

  const years = Array.from(
    { length: maxYear - minYear + 1 },
    (_, i) => maxYear - i
  );

  const getDaysInMonth = (month: number, year: number) => {
    return new Date(year, month, 0).getDate();
  };

  const days = month && year
    ? Array.from(
        { length: getDaysInMonth(parseInt(month), parseInt(year)) },
        (_, i) => i + 1
      )
    : Array.from({ length: 31 }, (_, i) => i + 1);

  useEffect(() => {
    if (day && month && year) {
      const selectedDate = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
      
      // Validate the date
      if (
        selectedDate.getDate() === parseInt(day) &&
        selectedDate.getMonth() === parseInt(month) - 1 &&
        selectedDate.getFullYear() === parseInt(year)
      ) {
        onSelect(selectedDate);
      }
    } else {
      onSelect(undefined);
    }
  }, [day, month, year, onSelect]);

  // Adjust day if it's out of range for the selected month
  useEffect(() => {
    if (day && month && year) {
      const maxDays = getDaysInMonth(parseInt(month), parseInt(year));
      if (parseInt(day) > maxDays) {
        setDay(maxDays.toString());
      }
    }
  }, [month, year]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <div className="space-y-2">
          <Label className="text-sm">Dag</Label>
          <Select value={day} onValueChange={setDay}>
            <SelectTrigger className="h-12">
              <SelectValue placeholder="Dag" />
            </SelectTrigger>
            <SelectContent className="max-h-[200px]">
              {days.map((d) => (
                <SelectItem key={d} value={d.toString()}>
                  {d}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label className="text-sm">Måned</Label>
          <Select value={month} onValueChange={setMonth}>
            <SelectTrigger className="h-12">
              <SelectValue placeholder="Måned" />
            </SelectTrigger>
            <SelectContent className="max-h-[200px]">
              {months.map((m) => (
                <SelectItem key={m.value} value={m.value}>
                  {m.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-2">
          <Label className="text-sm">År</Label>
          <Select value={year} onValueChange={setYear}>
            <SelectTrigger className="h-12">
              <SelectValue placeholder="År" />
            </SelectTrigger>
            <SelectContent className="max-h-[200px]">
              {years.map((y) => (
                <SelectItem key={y} value={y.toString()}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
};
