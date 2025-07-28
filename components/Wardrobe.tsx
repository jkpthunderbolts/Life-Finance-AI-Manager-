import React, { useState, useCallback, useEffect } from 'react';
import { ClothingItem } from '../types';
import { getOutfitSuggestion, generateCaptionForImage } from '../services/geminiService';
import { addDoc, collection, deleteDoc, doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../services/firebase';
import { User } from 'firebase/auth';

const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = error => reject(error);
    });
};

const WardrobeModal: React.FC<{
    isOpen: boolean, 
    onClose: () => void, 
    onAddItem: (item: Omit<ClothingItem, 'id'>) => void
}> = ({isOpen, onClose, onAddItem}) => {
    const [name, setName] = useState('');
    const [category, setCategory] = useState<'Top' | 'Bottom' | 'Outerwear' | 'Shoes' | 'Accessory'>('Top');
    const [imageData, setImageData] = useState('');
    const [isCaptioning, setIsCaptioning] = useState(false);

    if (!isOpen) return null;

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            const base64 = await fileToBase64(file);
            setImageData(base64);
        }
    };

    const handleGenerateCaption = async () => {
        if (!imageData) {
            alert("Please select an image first.");
            return;
        }
        setIsCaptioning(true);
        try {
            const caption = await generateCaptionForImage(imageData.split(',')[1]);
            setName(caption);
        } catch (error) {
            console.error(error);
            alert("Failed to generate caption.");
        } finally {
            setIsCaptioning(false);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if(!name || !imageData) {
            alert("Please fill name and upload an image.");
            return;
        }
        onAddItem({ name, category, imageData });
        setName('');
        setCategory('Top');
        setImageData('');
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 z-50 flex justify-center items-center" onClick={onClose}>
            <div className="bg-dark-card rounded-lg p-8 w-full max-w-md shadow-2xl" onClick={e => e.stopPropagation()}>
                <h2 className="text-2xl font-bold text-white mb-6">Add New Wardrobe Item</h2>
                <form onSubmit={handleSubmit} className="space-y-4">
                     <label className="block text-sm font-medium text-dark-text-secondary">Clothing Image</label>
                     <input type="file" accept="image/*" onChange={handleFileChange} className="w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-brand-primary file:text-white hover:file:bg-brand-secondary" required/>
                     {imageData && <img src={imageData} alt="Preview" className="mt-2 rounded-lg max-h-40 mx-auto" />}
                     
                     <div className="relative">
                         <input type="text" placeholder="Item Name (e.g., Black T-Shirt)" value={name} onChange={e => setName(e.target.value)} className="w-full bg-gray-800 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary" required/>
                         <button type="button" onClick={handleGenerateCaption} disabled={isCaptioning || !imageData} className="absolute right-2 top-1/2 -translate-y-1/2 bg-indigo-500 text-white px-2 py-1 rounded text-xs hover:bg-indigo-600 disabled:bg-gray-500">
                           {isCaptioning ? '...' : 'AI Caption'}
                         </button>
                     </div>

                     <select value={category} onChange={e => setCategory(e.target.value as any)} className="w-full bg-gray-800 border-2 border-dark-border rounded-lg p-3 text-dark-text-primary focus:outline-none focus:ring-2 focus:ring-brand-primary">
                        <option>Top</option> <option>Bottom</option> <option>Outerwear</option> <option>Shoes</option> <option>Accessory</option>
                     </select>
                     
                     <div className="flex justify-end gap-4 pt-4">
                        <button type="button" onClick={onClose} className="py-2 px-4 rounded-lg bg-dark-border text-white hover:bg-gray-600">Cancel</button>
                        <button type="submit" className="py-2 px-4 rounded-lg bg-brand-primary text-white hover:bg-brand-secondary">Add Item</button>
                     </div>
                </form>
            </div>
        </div>
    );
};


const Wardrobe: React.FC<{user: User, wardrobe: ClothingItem[], setWardrobe: (items: ClothingItem[] | ((prev: ClothingItem[]) => ClothingItem[])) => void}> = ({ user, wardrobe, setWardrobe }) => {
  const [userImage, setUserImage] = useState<string>('');
  const [suggestion, setSuggestion] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    const fetchUserImage = async () => {
        const userDocRef = doc(db, `users/${user.uid}`);
        const docSnap = await getDoc(userDocRef);
        if (docSnap.exists() && docSnap.data().userImage) {
            setUserImage(docSnap.data().userImage);
        }
    };
    fetchUserImage();
  }, [user]);

  const addItem = async (item: Omit<ClothingItem, 'id'>) => {
    const wardrobeColRef = collection(db, `users/${user.uid}/wardrobe`);
    const newDocRef = await addDoc(wardrobeColRef, item);
    setWardrobe(prev => [{ ...item, id: newDocRef.id }, ...prev]);
  };

  const deleteItem = async (id: string) => {
    const wardrobeDocRef = doc(db, `users/${user.uid}/wardrobe`, id);
    await deleteDoc(wardrobeDocRef);
    setWardrobe(prev => prev.filter(item => item.id !== id));
  };

  const handleUserImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files[0]) {
          const base64 = await fileToBase64(e.target.files[0]);
          setUserImage(base64);
          const userDocRef = doc(db, `users/${user.uid}`);
          await setDoc(userDocRef, { userImage: base64 }, { merge: true });
      }
  };

  const handleGetSuggestion = useCallback(async () => {
    if (wardrobe.length < 2) {
        setError('Add at least two items to your wardrobe for a suggestion.');
        return;
    }
    if (!userImage) {
        setError('Please upload a photo of yourself for personalized recommendations.');
        return;
    }
    setIsLoading(true);
    setError('');
    setSuggestion('');
    try {
      const occasion = "a casual day out";
      const result = await getOutfitSuggestion(occasion, wardrobe, userImage.split(',')[1]);
      setSuggestion(result);
    } catch (err) {
      setError('Failed to get suggestion. Please check your API key and try again.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [wardrobe, userImage]);

  return (
    <div className="animate-fade-in">
      <WardrobeModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onAddItem={addItem} />
      <div className="flex justify-between items-center mb-8">
        <h2 className="text-4xl font-extrabold text-white">My Wardrobe</h2>
        <button onClick={() => setIsModalOpen(true)} className="bg-brand-primary hover:bg-brand-secondary text-white font-bold py-2 px-4 rounded-lg transition-colors flex items-center gap-2">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" /></svg>
            Add New Item
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
        <div className="lg:col-span-2 bg-dark-card rounded-xl p-6 shadow-lg">
          <h3 className="text-xl font-bold text-dark-text-primary mb-4">AI Outfit Advisor</h3>
          <p className="text-dark-text-secondary mb-4">Get an outfit recommendation based on your wardrobe and your photo.</p>
          <button onClick={handleGetSuggestion} disabled={isLoading || wardrobe.length < 2 || !userImage} className="bg-indigo-500 hover:bg-indigo-600 disabled:bg-gray-500 disabled:cursor-not-allowed text-white font-bold py-2 px-6 rounded-lg transition-colors">
            {isLoading ? 'Thinking...' : 'Get Suggestion'}
          </button>
          {error && <p className="text-red-500 mt-4">{error}</p>}
          {suggestion && !isLoading && (
              <div className="mt-6 p-4 bg-gray-800 rounded-lg">
                  <p className="text-dark-text-primary whitespace-pre-wrap font-mono">{suggestion}</p>
              </div>
          )}
        </div>
        <div className="bg-dark-card rounded-xl p-6 shadow-lg flex flex-col items-center justify-center">
            <h3 className="text-xl font-bold text-dark-text-primary mb-4">Your Profile</h3>
            {userImage ? <img src={userImage} alt="User profile" className="w-32 h-32 rounded-full object-cover mb-4" /> : <div className="w-32 h-32 rounded-full bg-gray-800 flex items-center justify-center mb-4 text-dark-text-secondary">No Photo</div>}
            <label htmlFor="user-photo-upload" className="cursor-pointer bg-dark-border hover:bg-brand-primary/50 text-white font-bold py-2 px-4 rounded-lg transition-colors text-sm">
                {userImage ? 'Change Photo' : 'Upload Photo'}
            </label>
            <input id="user-photo-upload" type="file" className="hidden" accept="image/*" onChange={handleUserImageUpload} />
        </div>
      </div>

      {wardrobe.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {wardrobe.map(item => (
            <div key={item.id} className="bg-dark-card rounded-lg overflow-hidden shadow-lg group relative">
                <button onClick={() => deleteItem(item.id)} className="absolute top-2 right-2 z-10 bg-black/50 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-500">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
                <img src={item.imageData} alt={item.name} className="w-full h-56 object-cover group-hover:opacity-75 transition-opacity" />
                <div className="p-4">
                <h4 className="font-bold text-lg text-dark-text-primary truncate">{item.name}</h4>
                <p className="text-sm text-brand-light">{item.category}</p>
                </div>
            </div>
            ))}
        </div>
        ) : (
            <div className="text-center py-20 bg-dark-card rounded-lg">
                <h3 className="text-2xl font-bold text-white">Your Wardrobe is Empty</h3>
                <p className="text-dark-text-secondary mt-2">Click "Add New Item" to start building your collection!</p>
            </div>
        )
      }
    </div>
  );
};

export default Wardrobe;