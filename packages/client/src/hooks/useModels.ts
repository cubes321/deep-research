import { useEffect } from 'react';
import { api } from '../services/api';
import { useResearchStore } from '../store/research-store';

export function useModels() {
  const setModels = useResearchStore((s) => s.setModels);
  const setSelectedModel = useResearchStore((s) => s.setSelectedModel);
  const setModelsLoading = useResearchStore((s) => s.setModelsLoading);
  const models = useResearchStore((s) => s.models);
  const selectedModel = useResearchStore((s) => s.selectedModel);

  useEffect(() => {
    setModelsLoading(true);
    api
      .getModels()
      .then((models) => {
        setModels(models);
        if (models.length > 0 && !selectedModel) {
          setSelectedModel(models[0].id);
        }
      })
      .catch((err) => {
        console.error('Failed to load models:', err);
        setModels([]);
      })
      .finally(() => setModelsLoading(false));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return { models, selectedModel };
}
