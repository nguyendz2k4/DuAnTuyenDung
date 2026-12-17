import { useEffect, useState } from "react";
import jobService from "../services/jobService";

export default function useJobCategories() {
  const [state, setState] = useState({ categories: [], loading: true });

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await jobService.getCategories();
        const categories = (response.data ?? response).map(item => ({
          id: String(item.category_id ?? item.categoryId ?? item.id),
          name: item.name,
          description: item.description,
        }));
        if (active) setState({ categories, loading: false });
      } catch {
        if (active) setState({ categories: [], loading: false, error: true });
      }
    }
    load();
    return () => { active = false; };
  }, []);

  return state;
}
