import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { Upload, Trash2, ArrowUp, ArrowDown, Power, Clock } from 'lucide-react';

export default function Admin() {
  const [items, setItems] = useState([]);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    const { data, error } = await supabase
      .from('media_items')
      .select('*')
      .order('order_index', { ascending: true });

    if (error) {
      console.error('Error fetching items', error);
    } else {
      setItems(data || []);
    }
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `${fileName}`;

      // 1. Subir al Storage
      const { error: uploadError } = await supabase.storage
        .from('signage-images')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      // 2. Obtener URL pública
      const { data: publicUrlData } = supabase.storage
        .from('signage-images')
        .getPublicUrl(filePath);

      // 3. Guardar en Base de Datos
      const newOrder = items.length > 0 ? items[items.length - 1].order_index + 1 : 0;
      
      const { error: dbError } = await supabase.from('media_items').insert([
        {
          title: file.name,
          url: publicUrlData.publicUrl,
          duration: 10, // default 10s
          order_index: newOrder,
          is_active: true
        }
      ]);

      if (dbError) throw dbError;
      
      fetchItems();
    } catch (error) {
      alert('Error al subir la imagen: ' + error.message);
    } finally {
      setIsUploading(false);
      event.target.value = null; // reset input
    }
  };

  const toggleActive = async (id, currentStatus) => {
    await supabase.from('media_items').update({ is_active: !currentStatus }).eq('id', id);
    fetchItems();
  };

  const updateDuration = async (id, newDuration) => {
    await supabase.from('media_items').update({ duration: newDuration }).eq('id', id);
    fetchItems();
  };

  const deleteItem = async (item) => {
    if (!confirm('¿Estás seguro de eliminar esta imagen?')) return;

    try {
      // 1. Borrar de la Base de Datos
      await supabase.from('media_items').delete().eq('id', item.id);

      // 2. Extraer nombre de archivo de la URL y borrar del Storage
      const urlParts = item.url.split('/');
      const fileName = urlParts[urlParts.length - 1];
      
      await supabase.storage.from('signage-images').remove([fileName]);

      fetchItems();
    } catch (error) {
      alert('Error al eliminar: ' + error.message);
    }
  };

  const moveItem = async (index, direction) => {
    if (
      (direction === -1 && index === 0) || 
      (direction === 1 && index === items.length - 1)
    ) return;

    const currentItem = items[index];
    const swapItem = items[index + direction];

    // Intercambiar order_index
    await supabase.from('media_items').upsert([
      { id: currentItem.id, order_index: swapItem.order_index },
      { id: swapItem.id, order_index: currentItem.order_index }
    ]);

    fetchItems();
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6 md:p-12 text-gray-900">
      <div className="max-w-5xl mx-auto">
        <header className="mb-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">Panel de Control</h1>
            <p className="text-gray-500 mt-1">Administra el contenido de tus pantallas</p>
          </div>
          
          <div className="relative">
            <input 
              type="file" 
              accept="image/*" 
              onChange={handleFileUpload} 
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              disabled={isUploading}
            />
            <button 
              className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold text-white transition-all ${
                isUploading ? 'bg-blue-400 cursor-not-allowed' : 'bg-blue-600 hover:bg-blue-700 shadow-md hover:shadow-lg'
              }`}
            >
              <Upload size={20} />
              {isUploading ? 'Subiendo...' : 'Subir Nueva Imagen'}
            </button>
          </div>
        </header>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          {items.length === 0 ? (
            <div className="p-12 text-center text-gray-400">
              <p>No hay imágenes cargadas aún.</p>
            </div>
          ) : (
            <ul className="divide-y divide-gray-100">
              {items.map((item, index) => (
                <li key={item.id} className="p-4 md:p-6 flex flex-col md:flex-row items-center gap-6 hover:bg-gray-50 transition-colors">
                  <div className="relative group w-full md:w-48 h-32 rounded-lg overflow-hidden flex-shrink-0 bg-gray-200">
                    <img 
                      src={item.url} 
                      alt={item.title} 
                      className={`w-full h-full object-cover transition-opacity ${!item.is_active && 'opacity-50 grayscale'}`} 
                    />
                    {!item.is_active && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <span className="bg-black/70 text-white px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider">Inactivo</span>
                      </div>
                    )}
                  </div>
                  
                  <div className="flex-grow w-full">
                    <h3 className="font-semibold text-lg text-gray-800 truncate" title={item.title}>
                      {item.title}
                    </h3>
                    
                    <div className="mt-4 flex flex-wrap items-center gap-4">
                      {/* Estado */}
                      <button 
                        onClick={() => toggleActive(item.id, item.is_active)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                          item.is_active ? 'bg-green-100 text-green-700 hover:bg-green-200' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        <Power size={16} />
                        {item.is_active ? 'Activo' : 'Inactivo'}
                      </button>

                      {/* Duración */}
                      <div className="flex items-center gap-2 bg-gray-100 px-3 py-1.5 rounded-lg border border-transparent focus-within:border-blue-300 focus-within:bg-white transition-colors">
                        <Clock size={16} className="text-gray-500" />
                        <input
                          type="number"
                          min="1"
                          value={item.duration}
                          onChange={(e) => updateDuration(item.id, parseInt(e.target.value))}
                          className="w-16 bg-transparent outline-none text-sm font-medium text-gray-700"
                        />
                        <span className="text-sm text-gray-500">seg</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                    <div className="flex flex-col gap-1">
                      <button 
                        onClick={() => moveItem(index, -1)}
                        disabled={index === 0}
                        className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-md disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-gray-400 transition-colors"
                        title="Subir"
                      >
                        <ArrowUp size={20} />
                      </button>
                      <button 
                        onClick={() => moveItem(index, 1)}
                        disabled={index === items.length - 1}
                        className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-md disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-gray-400 transition-colors"
                        title="Bajar"
                      >
                        <ArrowDown size={20} />
                      </button>
                    </div>

                    <div className="w-px h-10 bg-gray-200 mx-2 hidden md:block"></div>

                    <button 
                      onClick={() => deleteItem(item)}
                      className="p-3 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors"
                      title="Eliminar imagen"
                    >
                      <Trash2 size={24} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
