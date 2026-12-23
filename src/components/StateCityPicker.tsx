import { useQuery } from '@tanstack/react-query';
import { getCities, getStates } from '../api/cities';
import { Field, Select } from './ui';

type Props = {
    state: string;
    city: string;
    onStateChange: (state: string) => void;
    onCityChange: (city: string) => void;
    stateError?: string;
    cityError?: string;
    allowAny?: boolean; // filter mode: "All states" / "All cities"
};
// Note: the parent clears `city` when the state changes (one update, so URL-backed state stays consistent).

/** State and city dropdowns backed by GET /city/states and GET /city?state= */
export function StateCityPicker({ state, city, onStateChange, onCityChange, stateError, cityError, allowAny }: Props) {
    const states = useQuery({ queryKey: ['states'], queryFn: getStates, staleTime: Infinity });
    const cities = useQuery({
        queryKey: ['cities', state],
        // The backend caps `limit` at 100; that covers every state's seeded cities.
        queryFn: () => getCities({ state, limit: 100, sortBy: 'city', sortOrder: 'ASC' }),
        enabled: !!state,
        staleTime: Infinity,
    });

    return (
        <div className="grid-2">
            <Field label="State" error={stateError ?? (states.isError ? 'Could not load states' : undefined)} htmlFor="state">
                <Select
                    id="state"
                    value={state}
                    onChange={(e) => onStateChange(e.target.value)}
                    disabled={states.isPending}
                >
                    <option value="">{states.isPending ? 'Loading…' : allowAny ? 'All states' : 'Select state'}</option>
                    {states.data?.map((s) => (
                        <option key={s} value={s}>
                            {s}
                        </option>
                    ))}
                </Select>
            </Field>
            <Field label="City" error={cityError ?? (cities.isError ? 'Could not load cities' : undefined)} htmlFor="city">
                <Select id="city" value={city} onChange={(e) => onCityChange(e.target.value)} disabled={!state || cities.isPending}>
                    <option value="">{!state ? 'Pick a state first' : cities.isPending ? 'Loading…' : allowAny ? 'All cities' : 'Select city'}</option>
                    {cities.data?.data.map((c) => (
                        <option key={c.id} value={c.city}>
                            {c.city}
                        </option>
                    ))}
                </Select>
            </Field>
        </div>
    );
}
