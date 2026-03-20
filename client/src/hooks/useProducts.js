import { useState, useEffect, useCallback } from 'react';
import { getProducts } from '../utils/api';

export function useProducts(filters = {}) {
  const [products, setProducts] = useState([]);
  const [stats, setStats] = useState(null);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await getProducts(filters);
      setProducts(data.data);
      setStats(data.stats);
      setPagination(data.pagination);
      setError(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch products');
    } finally {
      setLoading(false);
    }
  }, [JSON.stringify(filters)]); // eslint-disable-line

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  return { products, stats, pagination, loading, error, refetch: fetchProducts };
}
