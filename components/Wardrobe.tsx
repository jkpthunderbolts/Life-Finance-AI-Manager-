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
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex justify-center items-center p-2" onClick={onClose}>
            <div className="bg-dark-card/95 backdrop-blur-lg border border-gray-700/50 rounded-lg p-3 sm:p-4 w-full max-w-xs sm:max-w-sm shadow-2xl max-h-[90vh] overflow-y-auto animate-bounce-in" onClick={e => e.stopPropagation()}>
                <div className="flex items-center justify-between mb-3">
                    <h2 className="text-base sm:text-lg font-bold text-white">Add New Item</h2>
                    <button 
                        onClick={onClose}
                        className="text-gray-400 hover:text-white hover:bg-gray-700/50 rounded-md p-1.5 transition-all duration-200"
                    >
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                        </svg>
                    </button>
                </div>
                
                <form onSubmit={handleSubmit} className="space-y-3">
                    <div>
                        <label className="block text-xs font-medium text-gray-300 mb-1.5">Clothing Image</label>
                        <div className="space-y-1.5">
                            <input 
                                type="file" 
                                accept="image/*" 
                                onChange={handleFileChange}
                                className="w-full text-xs text-gray-400 file:mr-2 file:py-1.5 file:px-2.5 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-brand-primary file:text-white hover:file:bg-brand-secondary file:transition-all file:duration-200 border border-gray-600/50 rounded-md bg-gray-800/50"
                                required
                            />
                            {imageData && (
                                <div className="relative">
                                    <img src={imageData} alt="Preview" className="w-full max-h-24 object-cover rounded-md shadow-md" />
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent rounded-md" />
                                </div>
                            )}
                        </div>
                    </div>
                     
                    <div className="relative">
                        <label className="block text-xs font-medium text-gray-300 mb-1">Item Name</label>
                        <input 
                            type="text" 
                            placeholder="e.g., Black T-Shirt..." 
                            value={name} 
                            onChange={e => setName(e.target.value)}
                            className="w-full bg-gray-800/80 border border-gray-600/50 rounded-md p-2 pr-14 text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-transparent transition-all duration-200" 
                            required
                        />
                        <button 
                            type="button"
                            onClick={handleGenerateCaption}
                            disabled={isCaptioning || !imageData}
                            className="absolute right-0.5 top-[20px] bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 disabled:from-gray-500 disabled:to-gray-600 text-white px-1.5 py-1 rounded text-xs font-medium transition-all duration-200 disabled:cursor-not-allowed"
                        >
                            {isCaptioning ? (
                                <div className="flex items-center gap-1">
                                    <div className="w-2 h-2 border border-white border-t-transparent rounded-full animate-spin"></div>
                                    <span>AI</span>
                                </div>
                            ) : (
                                <div className="flex items-center gap-1">
                                    <svg className="w-2 h-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                                    </svg>
                                    <span>AI</span>
                                </div>
                            )}
                        </button>
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-gray-300 mb-1">Category</label>
                        <select 
                            value={category} 
                            onChange={e => setCategory(e.target.value as any)}
                            className="w-full bg-gray-800/80 border border-gray-600/50 rounded-md p-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-transparent transition-all duration-200"
                        >
                            <option value="Top">Top</option>
                            <option value="Bottom">Bottom</option>
                            <option value="Outerwear">Outerwear</option>
                            <option value="Shoes">Shoes</option>
                            <option value="Accessory">Accessory</option>
                        </select>
                    </div>
                     
                    <div className="flex flex-col sm:flex-row gap-2 mt-4">
                        <button 
                            type="submit"
                            className="flex-1 bg-gradient-to-r from-brand-primary to-brand-secondary hover:from-brand-secondary hover:to-brand-primary text-white font-semibold py-2 px-3 rounded-md transition-all duration-200 shadow-lg hover:shadow-xl text-sm"
                        >
                            Add Item
                        </button>
                        <button 
                            type="button" 
                            onClick={onClose}
                            className="flex-1 bg-gray-700/80 hover:bg-gray-600/80 text-white font-semibold py-2 px-3 rounded-md transition-all duration-200 text-sm"
                        >
                            Cancel
                        </button>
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
    <div className="animate-fade-in pb-safe">
      <WardrobeModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onAddItem={addItem} />
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-3 sm:mb-4 gap-2">
        <h2 className="text-lg sm:text-xl lg:text-2xl font-extrabold text-white">My Wardrobe</h2>
        <button 
          onClick={() => setIsModalOpen(true)} 
          className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:from-brand-secondary hover:to-brand-primary text-white font-semibold py-2 px-3 rounded-md transition-all duration-200 shadow-lg hover:shadow-xl text-sm"
        >
          <span className="flex items-center gap-1.5">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
            </svg>
            Add New Item
          </span>
        </button>
      </div>

      {/* AI Advisor and Profile Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-2 sm:gap-3 mb-4 sm:mb-5">
        <div className="lg:col-span-2 bg-dark-card/80 backdrop-blur-sm border border-gray-700/50 rounded-lg p-3 sm:p-4 shadow-lg">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-6 h-6 bg-gradient-to-r from-purple-500 to-pink-500 rounded-md flex items-center justify-center">
              <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-bold text-white">AI Outfit Advisor</h3>
              <p className="text-xs text-gray-400">Get personalized recommendations</p>
            </div>
          </div>
          
          <p className="text-gray-300 mb-3 text-xs sm:text-sm">Upload your photo and add wardrobe items to get AI-powered outfit suggestions.</p>
          
          <button 
            onClick={handleGetSuggestion}
            disabled={isLoading || wardrobe.length < 2 || !userImage}
            className="bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 disabled:from-gray-500 disabled:to-gray-600 text-white font-semibold py-2 px-3 rounded-md transition-all duration-200 shadow-lg hover:shadow-xl disabled:cursor-not-allowed text-sm"
          >
            {isLoading ? (
              <span className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                Thinking...
              </span>
            ) : (
              <span className="flex items-center gap-1.5">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
                Get Suggestion
              </span>
            )}
          </button>
          
          {error && (
            <div className="mt-2 p-2 bg-red-500/20 border border-red-500/30 rounded-md">
              <p className="text-red-300 flex items-center gap-1.5 text-xs">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {error}
              </p>
            </div>
          )}
          
          {suggestion && !isLoading && (
            <div className="mt-3 p-3 bg-gradient-to-br from-gray-800/80 to-gray-900/80 backdrop-blur-sm border border-gray-700/50 rounded-md animate-slide-up">
              <div className="flex items-center gap-1.5 mb-2">
                <svg className="w-3 h-3 text-purple-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
                <h4 className="text-white font-semibold text-xs">AI Recommendation</h4>
              </div>
              <p className="text-gray-200 whitespace-pre-wrap leading-relaxed text-xs">{suggestion}</p>
            </div>
          )}
        </div>
        
        <div className="bg-dark-card/80 backdrop-blur-sm border border-gray-700/50 rounded-lg p-3 sm:p-4 shadow-lg">
          <h3 className="text-sm sm:text-base font-bold text-white mb-3 text-center">Your Profile</h3>
          <div className="flex flex-col items-center">
            {userImage ? (
              <div className="relative mb-3">
                <img src={userImage} alt="User profile" className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover shadow-lg border-4 border-gray-600/50" />
                <div className="absolute inset-0 rounded-full bg-gradient-to-t from-black/20 to-transparent" />
              </div>
            ) : (
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-gradient-to-br from-gray-700 to-gray-800 flex items-center justify-center mb-3 border-4 border-gray-600/50">
                <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
            )}
            <label 
              htmlFor="user-photo-upload"
              className="cursor-pointer bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold py-2 px-3 rounded-md transition-all duration-200 shadow-lg hover:shadow-xl text-center text-xs"
            >
              <span className="flex items-center gap-1.5">
                <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                {userImage ? 'Change Photo' : 'Upload Photo'}
              </span>
            </label>
            <input id="user-photo-upload" type="file" className="hidden" accept="image/*" onChange={handleUserImageUpload} />
            <p className="text-xs text-gray-400 mt-1.5 text-center">Required for personalized recommendations</p>
          </div>
        </div>
      </div>

      {/* Wardrobe Items */}
      {wardrobe.length > 0 ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-white">Your Items ({wardrobe.length})</h3>
            <div className="text-xs text-gray-400">
              {wardrobe.filter(item => item.category === 'Top').length} Tops • {wardrobe.filter(item => item.category === 'Bottom').length} Bottoms • {wardrobe.filter(item => item.category === 'Shoes').length} Shoes
            </div>
          </div>
          
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2 sm:gap-3">
            {wardrobe.map((item, index) => (
              <div key={item.id} className={`bg-dark-card/80 backdrop-blur-sm border border-gray-700/50 rounded-lg overflow-hidden shadow-lg group hover:shadow-xl transition-all duration-200 animate-fade-in`} style={{animationDelay: `${index * 50}ms`}}>
                <div className="relative aspect-square">
                  <img src={item.imageData} alt={item.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200" />
                  <button 
                    onClick={() => deleteItem(item.id)}
                    className="absolute top-1.5 right-1.5 bg-red-500/80 hover:bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-all duration-200 shadow-lg"
                  >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                  <div className="absolute bottom-1.5 left-1.5 right-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <span className="inline-block bg-brand-primary/90 text-white text-xs px-1.5 py-0.5 rounded-full font-medium">
                      {item.category}
                    </span>
                  </div>
                </div>
                <div className="p-2">
                  <h4 className="font-semibold text-white truncate mb-0.5 text-sm">{item.name}</h4>
                  <p className="text-xs text-gray-400 capitalize">{item.category}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-12 bg-dark-card/50 backdrop-blur-sm border border-gray-700/30 rounded-lg">
          <div className="max-w-md mx-auto">
            <div className="w-16 h-16 bg-gradient-to-br from-gray-700 to-gray-800 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Your Wardrobe is Empty</h3>
            <p className="text-gray-400 mb-4 text-sm">Start building your digital wardrobe by adding your favorite clothing items!</p>
            <button 
              onClick={() => setIsModalOpen(true)}
              className="bg-gradient-to-r from-brand-primary to-brand-secondary hover:from-brand-secondary hover:to-brand-primary text-white font-semibold py-2.5 px-6 rounded-lg transition-all duration-200 shadow-lg hover:shadow-xl"
            >
              Add Your First Item
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Wardrobe;