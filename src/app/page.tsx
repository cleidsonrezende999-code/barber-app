"use client";

import { useState, useEffect } from "react";
import { Calendar, Clock, Scissors, User, MapPin, ChevronRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useRouter } from "next/navigation";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";

interface Barbershop {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  phone: string;
}

interface Service {
  id: string;
  name: string;
  price: number;
}

interface Barber {
  id: string;
  name: string;
  specialty: string;
  services: Service[];
  barbershopId: string;
  workingHours?: {
    start: string;
    end: string;
  };
}

interface Appointment {
  id: string;
  barberId: string;
  serviceId: string;
  date: string;
  time: string;
  clientName: string;
  clientPhone: string;
}

const brazilianStates = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA",
  "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN",
  "RS", "RO", "RR", "SC", "SP", "SE", "TO"
];

export default function BarberVip() {
  const router = useRouter();
  
  const [quizStep, setQuizStep] = useState(0);
  const [selectedState, setSelectedState] = useState("");
  const [selectedCity, setSelectedCity] = useState("");
  const [selectedBarbershopId, setSelectedBarbershopId] = useState("");
  
  const [barbershops, setBarbershops] = useState<Barbershop[]>([]);
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  
  const [selectedBarber, setSelectedBarber] = useState("");
  const [selectedService, setSelectedService] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedTime, setSelectedTime] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientPhone, setClientPhone] = useState("");
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);

  // Carregar dados do Supabase
  useEffect(() => {
    loadBarbersFromSupabase();
    loadAppointmentsFromSupabase();
    
    // Ainda carrega dados locais para barbearias (mantém compatibilidade)
    const savedShops = localStorage.getItem("barbershops");
    if (savedShops) setBarbershops(JSON.parse(savedShops));
  }, []);

  const loadBarbersFromSupabase = async () => {
    // Verifica se Supabase está configurado
    if (!isSupabaseConfigured() || !supabase) {
      // Usa localStorage silenciosamente
      const savedBarbers = localStorage.getItem("barbers");
      if (savedBarbers) setBarbers(JSON.parse(savedBarbers));
      return;
    }

    try {
      const { data, error } = await supabase
        .from('barbers')
        .select('*')
        .order('created_at', { ascending: true });

      if (error) throw error;

      if (data) {
        // Converte dados do Supabase para formato local
        const barbersData: Barber[] = data.map(barber => ({
          id: barber.id,
          name: barber.name,
          specialty: barber.specialty,
          services: [], // Serviços serão carregados do localStorage por enquanto
          barbershopId: '', // Será mapeado do localStorage
          workingHours: {
            start: barber.start_time,
            end: barber.end_time
          }
        }));

        // Mescla com dados locais para manter serviços e barbershopId
        const savedBarbers = localStorage.getItem("barbers");
        if (savedBarbers) {
          const localBarbers = JSON.parse(savedBarbers);
          const mergedBarbers = barbersData.map(supabaseBarber => {
            const localBarber = localBarbers.find((lb: Barber) => lb.name === supabaseBarber.name);
            return localBarber ? { ...supabaseBarber, services: localBarber.services, barbershopId: localBarber.barbershopId } : supabaseBarber;
          });
          setBarbers(mergedBarbers);
        } else {
          setBarbers(barbersData);
        }
      }
    } catch (error) {
      // Fallback silencioso para localStorage
      const savedBarbers = localStorage.getItem("barbers");
      if (savedBarbers) setBarbers(JSON.parse(savedBarbers));
    }
  };

  const loadAppointmentsFromSupabase = async () => {
    // Verifica se Supabase está configurado
    if (!isSupabaseConfigured() || !supabase) {
      // Usa localStorage silenciosamente
      const savedAppointments = localStorage.getItem("appointments");
      if (savedAppointments) setAppointments(JSON.parse(savedAppointments));
      return;
    }

    try {
      const { data, error } = await supabase
        .from('appointments')
        .select('*')
        .order('date', { ascending: true });

      if (error) throw error;

      if (data) {
        // Converte dados do Supabase para formato local
        const appointmentsData: Appointment[] = data.map(apt => ({
          id: apt.id,
          barberId: apt.barber_id,
          serviceId: apt.service,
          date: apt.date,
          time: apt.time,
          clientName: apt.client_name,
          clientPhone: apt.client_phone
        }));
        setAppointments(appointmentsData);
      }
    } catch (error) {
      // Fallback silencioso para localStorage
      const savedAppointments = localStorage.getItem("appointments");
      if (savedAppointments) setAppointments(JSON.parse(savedAppointments));
    }
  };

  // Função para gerar horários disponíveis baseado no horário de funcionamento do barbeiro
  // AGORA: Intervalos de 1 HORA (60 minutos)
  const generateTimeSlots = (barberId: string): string[] => {
    const barber = barbers.find(b => b.id === barberId);
    
    // Se não encontrar o barbeiro ou não tiver horário definido, usa horário padrão
    if (!barber || !barber.workingHours) {
      return [
        "09:00", "10:00", "11:00",
        "14:00", "15:00", "16:00",
        "17:00", "18:00", "19:00"
      ];
    }

    const { start, end } = barber.workingHours;
    const slots: string[] = [];
    
    // Converte horário de início e fim para minutos
    const [startHour, startMin] = start.split(':').map(Number);
    const [endHour, endMin] = end.split(':').map(Number);
    
    const startMinutes = startHour * 60 + startMin;
    const endMinutes = endHour * 60 + endMin;
    
    // Gera slots de 60 em 60 minutos (1 HORA)
    for (let minutes = startMinutes; minutes < endMinutes; minutes += 60) {
      const hour = Math.floor(minutes / 60);
      const min = minutes % 60;
      const timeString = `${hour.toString().padStart(2, '0')}:${min.toString().padStart(2, '0')}`;
      slots.push(timeString);
    }
    
    return slots;
  };

  const getCitiesByState = (state: string) => {
    return [...new Set(barbershops.filter(s => s.state === state).map(s => s.city))];
  };

  const getBarbershopsByCity = (city: string) => {
    return barbershops.filter(s => s.city === city && s.state === selectedState);
  };

  const getBarbersByBarbershop = (shopId: string) => {
    return barbers.filter(b => b.barbershopId === shopId);
  };

  const getSelectedBarberData = () => {
    return barbers.find(b => b.id === selectedBarber);
  };

  const isTimeSlotAvailable = (barberId: string, date: string, time: string) => {
    return !appointments.some(
      apt => apt.barberId === barberId && apt.date === date && apt.time === time
    );
  };

  const handleQuizNext = () => {
    if (quizStep === 0 && !selectedState) {
      alert("Selecione um estado!");
      return;
    }
    if (quizStep === 1 && !selectedCity) {
      alert("Selecione uma cidade!");
      return;
    }
    if (quizStep === 2 && !selectedBarbershopId) {
      alert("Selecione uma barbearia!");
      return;
    }
    
    if (quizStep < 2) {
      setQuizStep(quizStep + 1);
    } else {
      setQuizStep(3);
    }
  };

  const handleBooking = async () => {
    if (!selectedBarber || !selectedService || !selectedDate || !selectedTime || !clientName || !clientPhone) {
      alert("Por favor, preencha todos os campos!");
      return;
    }

    if (!isTimeSlotAvailable(selectedBarber, selectedDate, selectedTime)) {
      alert("Este horário já está reservado! Escolha outro horário.");
      return;
    }

    // Se Supabase não estiver configurado, salva apenas no localStorage
    if (!isSupabaseConfigured() || !supabase) {
      const newAppointment: Appointment = {
        id: Date.now().toString(),
        barberId: selectedBarber,
        serviceId: selectedService,
        date: selectedDate,
        time: selectedTime,
        clientName,
        clientPhone,
      };

      const updatedAppointments = [...appointments, newAppointment];
      setAppointments(updatedAppointments);
      localStorage.setItem("appointments", JSON.stringify(updatedAppointments));
      
      setShowSuccessMessage(true);
      setTimeout(() => {
        setShowSuccessMessage(false);
        setSelectedBarber("");
        setSelectedService("");
        setSelectedDate("");
        setSelectedTime("");
        setClientName("");
        setClientPhone("");
        setQuizStep(0);
        setSelectedState("");
        setSelectedCity("");
        setSelectedBarbershopId("");
      }, 3000);
      return;
    }

    try {
      // Salvar no Supabase
      const { data, error } = await supabase
        .from('appointments')
        .insert([
          {
            barber_id: selectedBarber,
            client_name: clientName,
            client_phone: clientPhone,
            service: selectedService,
            date: selectedDate,
            time: selectedTime,
            status: 'pending'
          }
        ])
        .select();

      if (error) throw error;

      if (data && data[0]) {
        const newAppointment: Appointment = {
          id: data[0].id,
          barberId: selectedBarber,
          serviceId: selectedService,
          date: selectedDate,
          time: selectedTime,
          clientName,
          clientPhone,
        };

        const updatedAppointments = [...appointments, newAppointment];
        setAppointments(updatedAppointments);
        
        // Também salva no localStorage como backup
        localStorage.setItem("appointments", JSON.stringify(updatedAppointments));
        
        // Mostrar mensagem de sucesso
        setShowSuccessMessage(true);
        
        // Resetar após 3 segundos
        setTimeout(() => {
          setShowSuccessMessage(false);
          setSelectedBarber("");
          setSelectedService("");
          setSelectedDate("");
          setSelectedTime("");
          setClientName("");
          setClientPhone("");
          setQuizStep(0);
          setSelectedState("");
          setSelectedCity("");
          setSelectedBarbershopId("");
        }, 3000);
      }
    } catch (error) {
      console.error('Erro ao criar agendamento:', error);
      alert('Erro ao criar agendamento. Tente novamente.');
    }
  };

  const handleResetQuiz = () => {
    setQuizStep(0);
    setSelectedState("");
    setSelectedCity("");
    setSelectedBarbershopId("");
    setSelectedBarber("");
    setSelectedService("");
  };

  // Função para gerar calendário
  const generateCalendar = () => {
    const today = new Date();
    const currentMonth = today.getMonth();
    const currentYear = today.getFullYear();
    
    const firstDay = new Date(currentYear, currentMonth, 1);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    
    const days = [];
    
    // Dias vazios antes do primeiro dia do mês
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    
    // Dias do mês
    for (let day = 1; day <= daysInMonth; day++) {
      const date = new Date(currentYear, currentMonth, day);
      const dateString = date.toISOString().split('T')[0];
      const isPast = date < new Date(today.getFullYear(), today.getMonth(), today.getDate());
      
      days.push({
        day,
        dateString,
        isPast,
        isToday: day === today.getDate()
      });
    }
    
    return days;
  };

  const monthNames = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
  const today = new Date();

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-[#F5F5F5]">
      {/* Mensagem de Sucesso */}
      {showSuccessMessage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <Card className="bg-[#1a1a1a] border-[#D4AF37] shadow-2xl max-w-md mx-4 animate-in fade-in zoom-in duration-300">
            <div className="p-8 text-center">
              <div className="mb-6 flex justify-center">
                <div className="bg-gradient-to-br from-[#D4AF37] to-[#FFD700] p-4 rounded-full">
                  <CheckCircle2 className="w-16 h-16 text-[#0B0B0B]" />
                </div>
              </div>
              <h3 className="text-3xl font-bold text-[#D4AF37] mb-3">
                Agendamento Concluído!
              </h3>
              <p className="text-[#F5F5F5]/80 text-lg">
                Seu horário foi reservado com sucesso. Até breve! ✂️
              </p>
            </div>
          </Card>
        </div>
      )}

      <header className="bg-gradient-to-r from-[#1a1a1a] to-[#0B0B0B] border-b border-[#D4AF37]/20 py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-[#D4AF37] to-[#FFD700] p-3 rounded-xl shadow-2xl">
              <Scissors className="w-8 h-8 text-[#0B0B0B]" />
            </div>
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold text-[#D4AF37] tracking-tight">
                Barber Vip
              </h1>
              <p className="text-sm text-[#D4AF37]/70">Excelência em Barbearia</p>
            </div>
          </div>
          
          <Button
            onClick={() => router.push("/auth")}
            className="bg-[#D4AF37] hover:bg-[#FFD700] text-[#0B0B0B] font-semibold transition-all duration-300 hover:scale-105 shadow-lg"
          >
            Área Admin
          </Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {quizStep < 3 ? (
          <div className="max-w-2xl mx-auto">
            <div className="text-center mb-8">
              <h2 className="text-3xl sm:text-4xl font-bold text-[#D4AF37] mb-3">
                Encontre sua Barbearia
              </h2>
              <p className="text-[#F5F5F5]/70 text-lg">
                Passo {quizStep + 1} de 3
              </p>
            </div>

            <div className="mb-8">
              <div className="flex gap-2">
                {[0, 1, 2].map((step) => (
                  <div
                    key={step}
                    className={`flex-1 h-2 rounded-full transition-all ${
                      step <= quizStep ? "bg-[#D4AF37]" : "bg-[#D4AF37]/20"
                    }`}
                  />
                ))}
              </div>
            </div>

            <Card className="bg-[#1a1a1a] border-[#D4AF37]/30 shadow-2xl">
              <div className="p-8">
                {quizStep === 0 && (
                  <div className="space-y-6">
                    <div className="flex items-center gap-3 mb-6">
                      <MapPin className="w-8 h-8 text-[#D4AF37]" />
                      <h3 className="text-2xl font-bold text-[#D4AF37]">
                        Selecione seu Estado
                      </h3>
                    </div>
                    
                    <Select value={selectedState} onValueChange={setSelectedState}>
                      <SelectTrigger className="bg-[#0B0B0B] border-[#D4AF37]/30 text-[#F5F5F5] h-14 text-lg">
                        <SelectValue placeholder="Escolha o estado" />
                      </SelectTrigger>
                      <SelectContent className="bg-[#1a1a1a] border-[#D4AF37]/30">
                        {brazilianStates.map((state) => (
                          <SelectItem
                            key={state}
                            value={state}
                            className="text-[#F5F5F5] focus:bg-[#D4AF37]/20 focus:text-[#D4AF37]"
                          >
                            {state}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {quizStep === 1 && (
                  <div className="space-y-6">
                    <div className="flex items-center gap-3 mb-6">
                      <MapPin className="w-8 h-8 text-[#D4AF37]" />
                      <h3 className="text-2xl font-bold text-[#D4AF37]">
                        Selecione sua Cidade
                      </h3>
                    </div>
                    
                    <Select value={selectedCity} onValueChange={setSelectedCity}>
                      <SelectTrigger className="bg-[#0B0B0B] border-[#D4AF37]/30 text-[#F5F5F5] h-14 text-lg">
                        <SelectValue placeholder="Escolha a cidade" />
                      </SelectTrigger>
                      <SelectContent className="bg-[#1a1a1a] border-[#D4AF37]/30">
                        {getCitiesByState(selectedState).length > 0 ? (
                          getCitiesByState(selectedState).map((city) => (
                            <SelectItem
                              key={city}
                              value={city}
                              className="text-[#F5F5F5] focus:bg-[#D4AF37]/20 focus:text-[#D4AF37]"
                            >
                              {city}
                            </SelectItem>
                          ))
                        ) : (
                          <SelectItem value="none" disabled className="text-[#F5F5F5]/50">
                            Nenhuma cidade disponível
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {quizStep === 2 && (
                  <div className="space-y-6">
                    <div className="flex items-center gap-3 mb-6">
                      <Scissors className="w-8 h-8 text-[#D4AF37]" />
                      <h3 className="text-2xl font-bold text-[#D4AF37]">
                        Escolha a Barbearia
                      </h3>
                    </div>
                    
                    <div className="space-y-3">
                      {getBarbershopsByCity(selectedCity).length > 0 ? (
                        getBarbershopsByCity(selectedCity).map((shop) => (
                          <Card
                            key={shop.id}
                            onClick={() => setSelectedBarbershopId(shop.id)}
                            className={`cursor-pointer transition-all duration-300 hover:scale-105 ${
                              selectedBarbershopId === shop.id
                                ? "bg-[#D4AF37]/20 border-[#D4AF37] shadow-[0_0_20px_rgba(212,175,55,0.3)]"
                                : "bg-[#0B0B0B] border-[#D4AF37]/20 hover:border-[#D4AF37]/50"
                            }`}
                          >
                            <div className="p-4">
                              <h4 className="text-lg font-bold text-[#D4AF37] mb-1">
                                {shop.name}
                              </h4>
                              <p className="text-sm text-[#F5F5F5]/60">{shop.address}</p>
                              <p className="text-sm text-[#F5F5F5]/60">{shop.phone}</p>
                            </div>
                          </Card>
                        ))
                      ) : (
                        <p className="text-center text-[#F5F5F5]/50 py-8">
                          Nenhuma barbearia disponível nesta cidade
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <div className="flex gap-3 mt-8">
                  {quizStep > 0 && (
                    <Button
                      onClick={() => setQuizStep(quizStep - 1)}
                      variant="outline"
                      className="flex-1 border-[#D4AF37]/30 text-[#D4AF37] hover:bg-[#D4AF37]/10 h-14"
                    >
                      Voltar
                    </Button>
                  )}
                  <Button
                    onClick={handleQuizNext}
                    className="flex-1 bg-gradient-to-r from-[#D4AF37] to-[#FFD700] hover:from-[#FFD700] hover:to-[#D4AF37] text-[#0B0B0B] font-bold h-14 transition-all duration-300 hover:scale-105 shadow-2xl"
                  >
                    {quizStep === 2 ? "Ver Barbeiros" : "Próximo"}
                    <ChevronRight className="w-5 h-5 ml-2" />
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        ) : (
          <div className="space-y-8">
            <div className="text-center mb-8">
              <Button
                onClick={handleResetQuiz}
                variant="outline"
                className="mb-4 border-[#D4AF37]/30 text-[#D4AF37] hover:bg-[#D4AF37]/10"
              >
                ← Voltar para seleção
              </Button>
              <h2 className="text-3xl sm:text-4xl font-bold text-[#D4AF37] mb-3">
                Escolha seu Barbeiro
              </h2>
              <p className="text-[#F5F5F5]/70 text-lg">
                {barbershops.find(s => s.id === selectedBarbershopId)?.name}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {getBarbersByBarbershop(selectedBarbershopId).length > 0 ? (
                getBarbersByBarbershop(selectedBarbershopId).map((barber) => (
                  <Card
                    key={barber.id}
                    className={`bg-[#1a1a1a] border-2 transition-all duration-300 hover:scale-105 hover:shadow-2xl cursor-pointer ${
                      selectedBarber === barber.id
                        ? "border-[#D4AF37] shadow-[0_0_30px_rgba(212,175,55,0.3)]"
                        : "border-[#D4AF37]/20 hover:border-[#D4AF37]/50"
                    }`}
                    onClick={() => {
                      setSelectedBarber(barber.id);
                      setSelectedService("");
                      setSelectedTime(""); // Limpa horário ao trocar de barbeiro
                    }}
                  >
                    <div className="p-6">
                      <div className="flex items-center gap-4 mb-4">
                        <div className="bg-gradient-to-br from-[#D4AF37] to-[#FFD700] p-3 rounded-full">
                          <User className="w-6 h-6 text-[#0B0B0B]" />
                        </div>
                        <div className="flex-1">
                          <h3 className="text-xl font-bold text-[#D4AF37]">{barber.name}</h3>
                          <p className="text-sm text-[#F5F5F5]/60">{barber.specialty}</p>
                          {barber.workingHours && (
                            <p className="text-xs text-[#FFD700] flex items-center gap-1 mt-1">
                              <Clock className="w-3 h-3" />
                              {barber.workingHours.start} - {barber.workingHours.end}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="space-y-2 pt-4 border-t border-[#D4AF37]/20">
                        <p className="text-sm text-[#D4AF37] font-semibold mb-2">Serviços:</p>
                        {barber.services && barber.services.length > 0 ? (
                          barber.services.map((service) => (
                            <div key={service.id} className="flex items-center justify-between text-sm">
                              <span className="text-[#F5F5F5]/70">{service.name}</span>
                              <span className="text-[#FFD700] font-bold">R$ {service.price.toFixed(2)}</span>
                            </div>
                          ))
                        ) : (
                          <p className="text-sm text-[#F5F5F5]/50">Nenhum serviço cadastrado</p>
                        )}
                      </div>
                    </div>
                  </Card>
                ))
              ) : (
                <div className="col-span-full text-center py-12">
                  <p className="text-[#F5F5F5]/50">
                    Nenhum barbeiro disponível nesta barbearia ainda
                  </p>
                </div>
              )}
            </div>

            {selectedBarber && getSelectedBarberData()?.services && getSelectedBarberData()!.services.length > 0 && (
              <Card className="bg-[#1a1a1a] border-[#D4AF37]/30 shadow-2xl">
                <div className="p-6 sm:p-8">
                  <h3 className="text-2xl font-bold text-[#D4AF37] mb-6 flex items-center gap-2">
                    <Scissors className="w-6 h-6" />
                    Escolha o Serviço e Complete seu Agendamento
                  </h3>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor="service" className="text-[#D4AF37] font-semibold">
                        Serviço Desejado
                      </Label>
                      <Select value={selectedService} onValueChange={setSelectedService}>
                        <SelectTrigger className="bg-[#0B0B0B] border-[#D4AF37]/30 text-[#F5F5F5] focus:border-[#D4AF37] focus:ring-[#D4AF37]">
                          <SelectValue placeholder="Selecione o serviço" />
                        </SelectTrigger>
                        <SelectContent className="bg-[#1a1a1a] border-[#D4AF37]/30">
                          {getSelectedBarberData()?.services.map((service) => (
                            <SelectItem
                              key={service.id}
                              value={service.id}
                              className="text-[#F5F5F5] focus:bg-[#D4AF37]/20 focus:text-[#D4AF37]"
                            >
                              {service.name} - R$ {service.price.toFixed(2)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="name" className="text-[#D4AF37] font-semibold">
                        Seu Nome
                      </Label>
                      <Input
                        id="name"
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        placeholder="Digite seu nome"
                        className="bg-[#0B0B0B] border-[#D4AF37]/30 text-[#F5F5F5] placeholder:text-[#F5F5F5]/40 focus:border-[#D4AF37] focus:ring-[#D4AF37]"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="phone" className="text-[#D4AF37] font-semibold">
                        Telefone
                      </Label>
                      <Input
                        id="phone"
                        value={clientPhone}
                        onChange={(e) => setClientPhone(e.target.value)}
                        placeholder="(00) 00000-0000"
                        className="bg-[#0B0B0B] border-[#D4AF37]/30 text-[#F5F5F5] placeholder:text-[#F5F5F5]/40 focus:border-[#D4AF37] focus:ring-[#D4AF37]"
                      />
                    </div>

                    {/* Calendário Visual */}
                    <div className="space-y-2 md:col-span-2">
                      <Label className="text-[#D4AF37] font-semibold flex items-center gap-2">
                        <Calendar className="w-5 h-5" />
                        Selecione a Data
                      </Label>
                      <div className="bg-[#0B0B0B] border border-[#D4AF37]/30 rounded-lg p-4">
                        <div className="text-center mb-4">
                          <h4 className="text-lg font-bold text-[#D4AF37]">
                            {monthNames[today.getMonth()]} {today.getFullYear()}
                          </h4>
                        </div>
                        
                        {/* Dias da semana */}
                        <div className="grid grid-cols-7 gap-2 mb-2">
                          {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((day) => (
                            <div key={day} className="text-center text-xs font-semibold text-[#D4AF37]/70 py-2">
                              {day}
                            </div>
                          ))}
                        </div>
                        
                        {/* Dias do mês */}
                        <div className="grid grid-cols-7 gap-2">
                          {generateCalendar().map((dayData, index) => {
                            if (!dayData) {
                              return <div key={`empty-${index}`} className="aspect-square" />;
                            }
                            
                            const isSelected = selectedDate === dayData.dateString;
                            const isPast = dayData.isPast;
                            
                            return (
                              <button
                                key={dayData.dateString}
                                onClick={() => !isPast && setSelectedDate(dayData.dateString)}
                                disabled={isPast}
                                className={`aspect-square rounded-lg flex items-center justify-center text-sm font-semibold transition-all duration-200 ${
                                  isPast
                                    ? "bg-[#1a1a1a] text-[#F5F5F5]/20 cursor-not-allowed"
                                    : isSelected
                                    ? "bg-gradient-to-br from-[#D4AF37] to-[#FFD700] text-[#0B0B0B] shadow-lg scale-110"
                                    : dayData.isToday
                                    ? "bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/50 hover:bg-[#D4AF37]/30"
                                    : "bg-[#1a1a1a] text-[#F5F5F5] hover:bg-[#D4AF37]/20 hover:text-[#D4AF37] hover:scale-105"
                                }`}
                              >
                                {dayData.day}
                              </button>
                            );
                          })}
                        </div>
                        
                        {selectedDate && (
                          <div className="mt-4 text-center text-sm text-[#D4AF37]">
                            Data selecionada: {new Date(selectedDate + 'T00:00:00').toLocaleDateString('pt-BR')}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="space-y-2 md:col-span-2">
                      <Label htmlFor="time" className="text-[#D4AF37] font-semibold">
                        Horário (Duração: 1 hora)
                      </Label>
                      <Select value={selectedTime} onValueChange={setSelectedTime}>
                        <SelectTrigger className="bg-[#0B0B0B] border-[#D4AF37]/30 text-[#F5F5F5] focus:border-[#D4AF37] focus:ring-[#D4AF37]">
                          <SelectValue placeholder="Selecione o horário" />
                        </SelectTrigger>
                        <SelectContent className="bg-[#1a1a1a] border-[#D4AF37]/30">
                          {generateTimeSlots(selectedBarber).map((time) => {
                            const available = isTimeSlotAvailable(selectedBarber, selectedDate, time);
                            return (
                              <SelectItem
                                key={time}
                                value={time}
                                disabled={!available}
                                className="text-[#F5F5F5] focus:bg-[#D4AF37]/20 focus:text-[#D4AF37]"
                              >
                                {time} {!available && "- Indisponível"}
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {selectedService && (
                    <div className="mt-6 p-4 bg-[#D4AF37]/10 border border-[#D4AF37]/30 rounded-lg">
                      <div className="flex items-center justify-between">
                        <span className="text-[#F5F5F5] font-semibold">Total do Serviço:</span>
                        <span className="text-2xl font-bold text-[#D4AF37]">
                          R$ {getSelectedBarberData()?.services.find(s => s.id === selectedService)?.price.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  )}

                  <Button
                    onClick={handleBooking}
                    className="w-full mt-8 bg-gradient-to-r from-[#D4AF37] to-[#FFD700] hover:from-[#FFD700] hover:to-[#D4AF37] text-[#0B0B0B] font-bold text-lg py-6 transition-all duration-300 hover:scale-105 shadow-2xl"
                  >
                    <Clock className="w-5 h-5 mr-2" />
                    Confirmar Agendamento
                  </Button>
                </div>
              </Card>
            )}
          </div>
        )}
      </main>

      <footer className="bg-[#1a1a1a] border-t border-[#D4AF37]/20 py-6 mt-12">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-[#D4AF37]/70">
            © 2024 Barber Vip - Excelência em Barbearia
          </p>
        </div>
      </footer>
    </div>
  );
}
