import React, { useState } from 'react';
import { catalogService } from '../../services/catalogService';
import { Modal } from '../common/Modal';
import { CurrencyDisplay } from '../common/CurrencyDisplay';
import { QuizRecommendationResponse, ProductCard as ProductCardType } from '../../types';
import { useCart } from '../../context/CartContext';

interface WellnessQuizModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectProduct?: (product: ProductCardType) => void;
}

export const WellnessQuizModal: React.FC<WellnessQuizModalProps> = ({
  isOpen,
  onClose,
  onSelectProduct,
}) => {
  const [step, setStep] = useState<number>(1);
  const [painPoint, setPainPoint] = useState<string>('desk_stiffness');
  const [intensity, setIntensity] = useState<string>('moderate');
  const [budget, setBudget] = useState<string>('medium');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [result, setResult] = useState<QuizRecommendationResponse | null>(null);

  const { addItem } = useCart();

  const handleFinish = async () => {
    setIsLoading(true);
    setStep(4);
    try {
      const data = await catalogService.getQuizRecommendations(painPoint, intensity, budget);
      setResult(data);
    } catch {
      // Error fallback
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setStep(1);
    setResult(null);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Interactive Wellness Recommendation Quiz"
      subtitle="Find your targeted Nigerian recovery protocol in 60 seconds"
      maxWidth="2xl"
    >
      {step === 1 && (
        <div className="space-y-4">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Step 1 of 3: Primary Physical Tension or Goal</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {[
              { id: 'desk_stiffness', title: 'Desk & Traffic Neck Stiffness', desc: 'Cervical tension from long office hours & Lagos commuting' },
              { id: 'post_workout', title: 'Post-Workout Athletic Soreness', desc: 'Lactic acid buildup, tight quads & hamstrings' },
              { id: 'foot_pain', title: 'Plantar Fasciitis & Foot Fatigue', desc: 'Aching soles, heel spurs & swollen ankles' },
              { id: 'cardio_fitness', title: 'Low-Impact Home Cardio', desc: 'Weight loss & stamina without knee strain' },
              { id: 'strength', title: 'Strength & Muscle Toning', desc: 'Free weights, bone density & resistance training' },
            ].map((opt) => (
              <button
                key={opt.id}
                onClick={() => setPainPoint(opt.id)}
                className={`p-4 rounded-2xl border text-left transition-all ${
                  painPoint === opt.id
                    ? 'border-brand-700 bg-brand-50/70 ring-2 ring-brand-700/20 shadow-sm'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <p className="font-extrabold text-slate-900">{opt.title}</p>
                <p className="text-[11px] text-slate-500 mt-1">{opt.desc}</p>
              </button>
            ))}
          </div>
          <div className="flex justify-end pt-4">
            <button
              onClick={() => setStep(2)}
              className="px-6 py-2.5 rounded-xl bg-brand-800 hover:bg-brand-900 text-white font-bold text-xs"
            >
              Continue to Step 2 &rarr;
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Step 2 of 3: Desired Therapy Intensity</p>
          <div className="grid grid-cols-1 gap-3 text-xs">
            {[
              { id: 'mild', title: 'Gentle & Soothing', desc: 'Warm relaxing thermotherapy and light vibration' },
              { id: 'moderate', title: 'Moderate Kneading (Recommended)', desc: 'Standard shiatsu pressure nodes mimicking therapist hands' },
              { id: 'intense', title: 'Clinical Deep Tissue Release', desc: 'High-torque stall force penetrating 12mm deep into muscle fascicles' },
            ].map((opt) => (
              <button
                key={opt.id}
                onClick={() => setIntensity(opt.id)}
                className={`p-4 rounded-2xl border text-left transition-all ${
                  intensity === opt.id
                    ? 'border-brand-700 bg-brand-50/70 ring-2 ring-brand-700/20 shadow-sm'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <p className="font-extrabold text-slate-900">{opt.title}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</p>
              </button>
            ))}
          </div>
          <div className="flex justify-between pt-4">
            <button
              onClick={() => setStep(1)}
              className="px-4 py-2.5 text-slate-500 font-bold text-xs"
            >
              &larr; Back
            </button>
            <button
              onClick={() => setStep(3)}
              className="px-6 py-2.5 rounded-xl bg-brand-800 hover:bg-brand-900 text-white font-bold text-xs"
            >
              Continue to Step 3 &rarr;
            </button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4">
          <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">Step 3 of 3: Target Investment Range</p>
          <div className="grid grid-cols-1 gap-3 text-xs">
            {[
              { id: 'budget', title: 'Starter Essentials (Under ₦50,000)', desc: 'Targeted wraps, foam rollers & orthopedic mats' },
              { id: 'medium', title: 'Professional Recovery (₦50,000 - ₦200,000)', desc: 'Percussion guns, 3D reflexology foot massagers & spin bikes' },
              { id: 'premium', title: 'Commercial Grade (₦200,000+)', desc: 'Motorized heavy-duty treadmills & multi-stage massage chairs' },
            ].map((opt) => (
              <button
                key={opt.id}
                onClick={() => setBudget(opt.id)}
                className={`p-4 rounded-2xl border text-left transition-all ${
                  budget === opt.id
                    ? 'border-brand-700 bg-brand-50/70 ring-2 ring-brand-700/20 shadow-sm'
                    : 'border-slate-200 hover:border-slate-300 bg-white'
                }`}
              >
                <p className="font-extrabold text-slate-900">{opt.title}</p>
                <p className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</p>
              </button>
            ))}
          </div>
          <div className="flex justify-between pt-4">
            <button
              onClick={() => setStep(2)}
              className="px-4 py-2.5 text-slate-500 font-bold text-xs"
            >
              &larr; Back
            </button>
            <button
              onClick={handleFinish}
              className="px-6 py-2.5 rounded-xl bg-brand-800 hover:bg-brand-900 text-white font-bold text-xs shadow-md shadow-brand-900/20"
            >
              Generate My Clinical Recommendations ✨
            </button>
          </div>
        </div>
      )}

      {step === 4 && (
        <div>
          {isLoading ? (
            <div className="py-16 text-center text-xs text-slate-500">
              <div className="w-8 h-8 border-2 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              Analyzing clinical therapeutic parameters...
            </div>
          ) : result ? (
            <div className="space-y-6">
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs">
                <p className="font-black text-emerald-900 uppercase tracking-wide text-[10px] mb-1">Recommended Recovery Strategy</p>
                <p className="text-emerald-800 font-semibold leading-relaxed">{result.recommendation_summary}</p>
              </div>

              <div>
                <h4 className="text-xs font-black text-slate-900 uppercase tracking-wider mb-3">Targeted Equipment Match:</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {result.recommended_products.map((p) => (
                    <div
                      key={p.id}
                      className="p-3 rounded-2xl border border-slate-200 bg-white flex items-center gap-3 text-xs shadow-sm hover:border-brand-300 transition-colors cursor-pointer"
                      onClick={() => {
                        onClose();
                        if (onSelectProduct) {
                          onSelectProduct(p);
                        } else {
                          window.location.href = `/products/${p.slug}`;
                        }
                      }}
                    >
                      <img src={p.primary_image} alt={p.name} className="w-16 h-16 object-cover rounded-xl bg-slate-50 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="font-extrabold text-slate-900 truncate">{p.name}</p>
                        <CurrencyDisplay amount={p.price_min} className="font-black text-brand-700 text-xs block my-0.5" />
                        <span className="text-[10px] text-emerald-700 font-bold">🛡️ {p.warranty_months}M Warranty</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                <button
                  onClick={handleReset}
                  className="text-xs font-bold text-slate-500 hover:text-slate-800"
                >
                  Restart Quiz
                </button>
                <button
                  onClick={onClose}
                  className="px-6 py-2.5 rounded-xl bg-slate-900 text-white font-bold text-xs"
                >
                  Close & Explore Shop
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-xs text-slate-500">
              No specific recommendations generated. Please try again.
            </div>
          )}
        </div>
      )}
    </Modal>
  );
};

