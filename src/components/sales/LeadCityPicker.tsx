import React, { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { FilterSelectField } from "@components/ui/FilterSelectField";
import { listSalesCities } from "@api/citiesApi";

interface LeadCityPickerProps {
  value?: string;
  onChange: (cityName: string) => void;
  disabled?: boolean;
}

export const LeadCityPicker: React.FC<LeadCityPickerProps> = ({
  value,
  onChange,
  disabled = false
}) => {
  const { data: cities = [], isLoading } = useQuery({
    queryKey: ["sales-cities"],
    queryFn: listSalesCities
  });

  const options = useMemo(
    () =>
      cities.map(city => ({
        id: city.name,
        label: city.state ? `${city.name}, ${city.state}` : city.name
      })),
    [cities]
  );

  const selectedId = useMemo(() => {
    const trimmed = value?.trim();
    if (!trimmed) return null;
    const match = options.find(opt => opt.id.toLowerCase() === trimmed.toLowerCase());
    return match?.id ?? trimmed;
  }, [options, value]);

  return (
    <FilterSelectField
      label={isLoading ? "City (loading…)" : "City"}
      options={options}
      value={selectedId}
      onChange={id => onChange(id ?? "")}
      allLabel="Select city"
      disabled={disabled || isLoading}
    />
  );
};
