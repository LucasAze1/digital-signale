import { useState, useEffect, useRef } from 'react';
import { supabase } from '../lib/supabaseClient';

export default function Display() {
  const [items, setItems] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFading, setIsFading] = useState(false);
  const timeoutRef = useRef(null);

  const fetchItems = async () => {
    try {
      const { data, error } = await supabase
        .from('media_items')
        .select('*')
        .eq('is_active', true)
        .order('order_index', { ascending: true });

      if (error) throw error;
      
      const validData = data || [];
      setItems(validData);
      localStorage.setItem('signage_offline_cache', JSON.stringify(validData));
    } catch (err) {
      console.error('Error fetching items, falling back to local cache', err);
      const cached = localStorage.getItem('signage_offline_cache');
      if (cached) {
        setItems(JSON.parse(cached));
      }
    }
  };

  useEffect(() => {
    fetchItems();

    const channel = supabase
      .channel('schema-db-changes')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'media_items' },
        (payload) => {
          console.log('Realtime update received!', payload);
          fetchItems();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (items.length === 0) return;

    if (currentIndex >= items.length) {
      setCurrentIndex(0);
      return;
    }

    const currentItem = items[currentIndex];
    // Asegurarse de que el tiempo mínimo sea de 3 segundos para evitar bugs
    const durationMs = Math.max((currentItem.duration || 10) * 1000, 3000);

    // Iniciar el fade out antes de cambiar la imagen
    const fadeOutDelay = durationMs - 1000;

    timeoutRef.current = setTimeout(() => {
      setIsFading(true);
      
      setTimeout(() => {
        setCurrentIndex((prev) => (prev + 1) % items.length);
        setIsFading(false);
      }, 1000); // 1s para la transición de fade
      
    }, fadeOutDelay);

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [currentIndex, items]);

  if (items.length === 0) {
    return (
      <div className="h-screen w-screen bg-black flex items-center justify-center cursor-none">
        <h1 className="text-white text-3xl opacity-50">Esperando contenido...</h1>
      </div>
    );
  }

  const currentItem = items[currentIndex];

  return (
    <div className="h-screen w-screen bg-black overflow-hidden cursor-none relative">
      <img
        src={currentItem.url}
        alt={currentItem.title || 'Digital Signage'}
        className={`w-full h-full object-cover transition-opacity duration-1000 ${
          isFading ? 'opacity-0' : 'opacity-100'
        }`}
      />
    </div>
  );
}
