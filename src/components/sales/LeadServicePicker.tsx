import React, { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { FilterSelectField } from "@components/ui/FilterSelectField";
import { listSalesServicesPicker } from "@api/salesApi";

interface LeadServicePickerProps {
  value?: string;
  onChange: (serviceName: string) => void;
  disabled?: boolean;
}

export const LeadServicePicker: React.FC<LeadServicePickerProps> = ({
  value,
  onChange,
  disabled = false
}) => {
  const { data: services = [], isLoading } = useQuery({
    queryKey: ["sales-services-picker"],
    queryFn: listSalesServicesPicker
  });

  const options = useMemo(
    () =>
      services
        .filter(s => s.isActive !== false)
        .map(service => ({
          id: service.name,
          label: service.name
        })),
    [services]
  );

  const selectedId = useMemo(() => {
    const trimmed = value?.trim();
    if (!trimmed) return null;
    const match = options.find(opt => opt.id.toLowerCase() === trimmed.toLowerCase());
    return match?.id ?? trimmed;
  }, [options, value]);

  return (
    <FilterSelectField
      label={isLoading ? "Service pitched (loading…)" : "Service pitched"}
      options={options}
      value={selectedId}
      onChange={id => onChange(id ?? "")}
      allLabel="Select service"
      disabled={disabled || isLoading}
    />
  );
};
