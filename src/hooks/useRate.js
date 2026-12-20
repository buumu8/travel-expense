import { useEffect, useState } from 'react'
import { getRateToTHB } from '../lib/fx'

export function useRate(currency) {
    const [rate, setRate] = useState(null)
    useEffect(() => {
        let alive = true
        getRateToTHB(currency).then((r) => alive && setRate(r))
        return () => { alive = false }
    }, [currency])
    return rate
}