"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Scissors, Plus, DollarSign, User, LogOut, Store, MapPin, X, Trash2, Calendar, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { supabase } from "@/lib/supabase";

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

const serviceTypes = [
  { id: "corte", name: "Corte" },
  { id: "corte-barba", name: "Corte + Barba" },
  { id: "corte-pigmentacao", name: "Corte + Pigmentação" },
  { id: "pezinho", name: "Pezinho" },
];

export default function AdminPage() {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  
  const [barbershops, setBarbershops] = useState<Barbershop[]>([]);
  const [selectedBarbershop, setSelectedBarbershop] = useState<string>("");
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  
  const [newShopName, setNewShopName] = useState("");
  const [newShopAddress, setNewShopAddress] = useState("");
  const [newShopCity, setNewShopCity] = useState("");
  const [newShopState, setNewShopState] = useState("");
  const [newShopPhone, setNewShopPhone] = useState("");
  
  const [newBarberName, setNewBarberName] = useState("");
  const [newBarberSpecialty, setNewBarberSpecialty] = useState("");
  const [selectedServices, setSelectedServices] = useState<{[key: string]: string}>({});
  const [workingHoursStart, setWorkingHoursStart] = useState("08:00");
  const [workingHoursEnd, setWorkingHoursEnd] = useState("18:00");

  // Estados para confirmação de exclusão
  const [confirmDeleteShop, setConfirmDeleteShop] = useState<string | null>(null);
  const [confirmDeleteBarber, setConfirmDeleteBarber] = useState<string | null>(null);

  useEffect(() => {
    const auth = localStorage.getItem("adminAuth");
    const email = localStorage.getItem("adminEmail");
    
    if (auth === "true" && email) {
      setIsAuthenticated(true);
      setAdminEmail(email);
      
      loadBarbershops();
      loadBarbers();
      loadAppointments();
    } else {
      router.push("/auth");
    }
  }, [router]);

  const loadBarbershops = () => {
    const savedShops = localStorage.getItem("barbershops");
    if (savedShops) setBarbershops(JSON.parse(savedShops));
  };

  const loadBarbers = async () => {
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
          services: [],
          barbershopId: '',
          workingHours: {
            start: barber.start_time,
            end: barber.end_time
          }
        }));

        // Mescla com dados locais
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
      console.error('Erro ao carregar barbeiros:', error);
      const savedBarbers = localStorage.getItem("barbers");
      if (savedBarbers) setBarbers(JSON.parse(savedBarbers));
    }
  };

  const loadAppointments = async () => {
    try {
      const { data, error } = await supabase
        .from('appointments')
        .select('*')
        .order('date', { ascending: true });

      if (error) throw error;

      if (data) {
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
      console.error('Erro ao carregar agendamentos:', error);
      const savedAppointments = localStorage.getItem("appointments");
      if (savedAppointments) setAppointments(JSON.parse(savedAppointments));
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("adminAuth");
    localStorage.removeItem("adminEmail");
    router.push("/");
  };

  const handleAddBarbershop = () => {
    if (!newShopName || !newShopAddress || !newShopCity || !newShopState || !newShopPhone) {
      alert("Preencha todos os campos da barbearia!");
      return;
    }

    const newShop: Barbershop = {
      id: Date.now().toString(),
      name: newShopName,
      address: newShopAddress,
      city: newShopCity,
      state: newShopState,
      phone: newShopPhone,
    };

    const updatedShops = [...barbershops, newShop];
    setBarbershops(updatedShops);
    localStorage.setItem("barbershops", JSON.stringify(updatedShops));
    
    setNewShopName("");
    setNewShopAddress("");
    setNewShopCity("");
    setNewShopState("");
    setNewShopPhone("");
    
    alert("Barbearia cadastrada com sucesso!");
  };

  const handleRemoveBarbershop = (shopId: string) => {
    const shopToRemove = barbershops.find(s => s.id === shopId);
    
    if (!shopToRemove) {
      alert("Barbearia não encontrada!");
      return;
    }

    const shopBarbers = barbers.filter(b => b.barbershopId === shopId);
    
    // Remove a barbearia
    const updatedShops = barbershops.filter(s => s.id !== shopId);
    setBarbershops(updatedShops);
    localStorage.setItem("barbershops", JSON.stringify(updatedShops));
    
    // Remove todos os barbeiros da barbearia
    const barberIds = shopBarbers.map(b => b.id);
    const updatedBarbers = barbers.filter(b => b.barbershopId !== shopId);
    setBarbers(updatedBarbers);
    localStorage.setItem("barbers", JSON.stringify(updatedBarbers));
    
    // Remove todos os agendamentos dos barbeiros da barbearia
    const updatedAppointments = appointments.filter(apt => !barberIds.includes(apt.barberId));
    setAppointments(updatedAppointments);
    localStorage.setItem("appointments", JSON.stringify(updatedAppointments));
    
    // Limpa seleção se era a barbearia selecionada
    if (selectedBarbershop === shopId) {
      setSelectedBarbershop("");
    }
    
    setConfirmDeleteShop(null);
    alert(`Barbearia "${shopToRemove.name}" removida com sucesso!`);
  };

  const handleAddBarber = async () => {
    if (!selectedBarbershop) {
      alert("Selecione uma barbearia primeiro!");
      return;
    }
    
    if (!newBarberName) {
      alert("Preencha pelo menos o nome do barbeiro!");
      return;
    }

    const services: Service[] = Object.entries(selectedServices)
      .filter(([_, price]) => price && parseFloat(price) > 0)
      .map(([serviceId, price]) => ({
        id: serviceId,
        name: serviceTypes.find(s => s.id === serviceId)?.name || "",
        price: parseFloat(price),
      }));

    try {
      // Salvar no Supabase
      const { data, error } = await supabase
        .from('barbers')
        .insert([
          {
            name: newBarberName,
            specialty: newBarberSpecialty || "Barbeiro",
            start_time: workingHoursStart,
            end_time: workingHoursEnd
          }
        ])
        .select();

      if (error) throw error;

      if (data && data[0]) {
        const newBarber: Barber = {
          id: data[0].id,
          name: newBarberName,
          specialty: newBarberSpecialty || "Barbeiro",
          services: services,
          barbershopId: selectedBarbershop,
          workingHours: {
            start: workingHoursStart,
            end: workingHoursEnd,
          },
        };

        const updatedBarbers = [...barbers, newBarber];
        setBarbers(updatedBarbers);
        localStorage.setItem("barbers", JSON.stringify(updatedBarbers));
        
        setNewBarberName("");
        setNewBarberSpecialty("");
        setSelectedServices({});
        setWorkingHoursStart("08:00");
        setWorkingHoursEnd("18:00");
        
        alert("Barbeiro adicionado com sucesso!");
      }
    } catch (error) {
      console.error('Erro ao adicionar barbeiro:', error);
      alert('Erro ao adicionar barbeiro. Tente novamente.');
    }
  };

  const handleUpdateServicePrice = (barberId: string, serviceId: string, newPrice: number) => {
    const updatedBarbers = barbers.map(b => {
      if (b.id === barberId) {
        return {
          ...b,
          services: (b.services || []).map(s => 
            s.id === serviceId ? { ...s, price: newPrice } : s
          )
        };
      }
      return b;
    });
    setBarbers(updatedBarbers);
    localStorage.setItem("barbers", JSON.stringify(updatedBarbers));
    alert("Preço atualizado com sucesso!");
  };

  const handleRemoveBarber = (barberId: string) => {
    const barberToRemove = barbers.find(b => b.id === barberId);
    
    if (!barberToRemove) {
      alert("Barbeiro não encontrado!");
      return;
    }

    // Remove o barbeiro
    const updatedBarbers = barbers.filter(b => b.id !== barberId);
    setBarbers(updatedBarbers);
    localStorage.setItem("barbers", JSON.stringify(updatedBarbers));
    
    // Remove os agendamentos associados ao barbeiro
    const updatedAppointments = appointments.filter(apt => apt.barberId !== barberId);
    setAppointments(updatedAppointments);
    localStorage.setItem("appointments", JSON.stringify(updatedAppointments));
    
    setConfirmDeleteBarber(null);
    alert(`Barbeiro "${barberToRemove.name}" removido com sucesso!`);
  };

  const getShopBarbers = (shopId: string) => {
    return barbers.filter(b => b.barbershopId === shopId);
  };

  const getBarberAppointments = (barberId: string) => {
    return appointments.filter(apt => apt.barberId === barberId);
  };

  const getServiceName = (serviceId: string) => {
    return serviceTypes.find(s => s.id === serviceId)?.name || serviceId;
  };

  const formatDate = (dateString: string) => {
    const [year, month, day] = dateString.split('-');
    return `${day}/${month}/${year}`;
  };

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-[#F5F5F5]">
      <header className="bg-gradient-to-r from-[#1a1a1a] to-[#0B0B0B] border-b border-[#D4AF37]/20 py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-[#D4AF37] to-[#FFD700] p-3 rounded-xl shadow-2xl">
              <Scissors className="w-8 h-8 text-[#0B0B0B]" />
            </div>
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold text-[#D4AF37] tracking-tight">
                Barber Vip - Admin
              </h1>
              <p className="text-sm text-[#D4AF37]/70">{adminEmail}</p>
            </div>
          </div>
          
          <Button
            onClick={handleLogout}
            variant="outline"
            className="border-[#D4AF37]/30 text-[#D4AF37] hover:bg-[#D4AF37]/10"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Sair
          </Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="space-y-8">
          <Card className="bg-[#1a1a1a] border-[#D4AF37]/30 shadow-2xl">
            <div className="p-6 sm:p-8">
              <h3 className="text-2xl font-bold text-[#D4AF37] mb-6 flex items-center gap-2">
                <Store className="w-6 h-6" />
                Cadastrar Nova Barbearia
              </h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <Input
                  value={newShopName}
                  onChange={(e) => setNewShopName(e.target.value)}
                  placeholder="Nome da barbearia"
                  className="bg-[#0B0B0B] border-[#D4AF37]/30 text-[#F5F5F5] placeholder:text-[#F5F5F5]/40"
                />
                <Input
                  value={newShopAddress}
                  onChange={(e) => setNewShopAddress(e.target.value)}
                  placeholder="Endereço completo"
                  className="bg-[#0B0B0B] border-[#D4AF37]/30 text-[#F5F5F5] placeholder:text-[#F5F5F5]/40"
                />
                <Input
                  value={newShopCity}
                  onChange={(e) => setNewShopCity(e.target.value)}
                  placeholder="Cidade"
                  className="bg-[#0B0B0B] border-[#D4AF37]/30 text-[#F5F5F5] placeholder:text-[#F5F5F5]/40"
                />
                <Input
                  value={newShopState}
                  onChange={(e) => setNewShopState(e.target.value)}
                  placeholder="Estado (UF)"
                  className="bg-[#0B0B0B] border-[#D4AF37]/30 text-[#F5F5F5] placeholder:text-[#F5F5F5]/40"
                />
                <Input
                  value={newShopPhone}
                  onChange={(e) => setNewShopPhone(e.target.value)}
                  placeholder="Telefone"
                  className="bg-[#0B0B0B] border-[#D4AF37]/30 text-[#F5F5F5] placeholder:text-[#F5F5F5]/40"
                />
              </div>
              
              <Button
                onClick={handleAddBarbershop}
                className="w-full mt-4 bg-[#D4AF37] hover:bg-[#FFD700] text-[#0B0B0B] font-semibold"
              >
                <Plus className="w-4 h-4 mr-2" />
                Cadastrar Barbearia
              </Button>
            </div>
          </Card>

          {barbershops.length > 0 && (
            <div className="space-y-6">
              <h3 className="text-2xl font-bold text-[#D4AF37]">Minhas Barbearias</h3>
              
              {barbershops.map((shop) => (
                <Card key={shop.id} className="bg-[#1a1a1a] border-[#D4AF37]/30">
                  <div className="p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="bg-gradient-to-br from-[#D4AF37] to-[#FFD700] p-3 rounded-full">
                          <Store className="w-6 h-6 text-[#0B0B0B]" />
                        </div>
                        <div>
                          <h4 className="text-xl font-bold text-[#D4AF37]">{shop.name}</h4>
                          <p className="text-sm text-[#F5F5F5]/60 flex items-center gap-1">
                            <MapPin className="w-3 h-3" />
                            {shop.address}, {shop.city} - {shop.state}
                          </p>
                          <p className="text-sm text-[#F5F5F5]/60">{shop.phone}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedBarbershop(shop.id);
                          }}
                          className={`${
                            selectedBarbershop === shop.id
                              ? "bg-[#D4AF37] text-[#0B0B0B]"
                              : "bg-[#D4AF37]/20 text-[#D4AF37]"
                          } hover:bg-[#D4AF37] hover:text-[#0B0B0B]`}
                        >
                          {selectedBarbershop === shop.id ? "Selecionada" : "Selecionar"}
                        </Button>
                        
                        {confirmDeleteShop === shop.id ? (
                          <div className="flex items-center gap-2 bg-red-600/20 p-2 rounded-lg">
                            <span className="text-xs text-red-400 whitespace-nowrap">Confirmar exclusão?</span>
                            <Button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveBarbershop(shop.id);
                              }}
                              size="sm"
                              className="bg-red-600 hover:bg-red-700 text-white h-7 px-2"
                            >
                              Sim
                            </Button>
                            <Button
                              onClick={(e) => {
                                e.stopPropagation();
                                setConfirmDeleteShop(null);
                              }}
                              size="sm"
                              variant="ghost"
                              className="text-[#F5F5F5] hover:bg-[#F5F5F5]/10 h-7 px-2"
                            >
                              Não
                            </Button>
                          </div>
                        ) : (
                          <Button
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmDeleteShop(shop.id);
                            }}
                            variant="ghost"
                            size="sm"
                            className="bg-red-600/20 hover:bg-red-600 text-red-400 hover:text-white transition-all"
                            title="Remover barbearia"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>

                    {selectedBarbershop === shop.id && (
                      <div className="mt-6 pt-6 border-t border-[#D4AF37]/20">
                        <h5 className="text-lg font-bold text-[#D4AF37] mb-4 flex items-center gap-2">
                          <Plus className="w-5 h-5" />
                          Adicionar Barbeiro nesta Barbearia
                        </h5>
                        
                        <div className="space-y-4">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Input
                              value={newBarberName}
                              onChange={(e) => setNewBarberName(e.target.value)}
                              placeholder="Nome do barbeiro *"
                              className="bg-[#0B0B0B] border-[#D4AF37]/30 text-[#F5F5F5] placeholder:text-[#F5F5F5]/40"
                            />
                            <Input
                              value={newBarberSpecialty}
                              onChange={(e) => setNewBarberSpecialty(e.target.value)}
                              placeholder="Especialidade (opcional)"
                              className="bg-[#0B0B0B] border-[#D4AF37]/30 text-[#F5F5F5] placeholder:text-[#F5F5F5]/40"
                            />
                          </div>

                          <div className="space-y-3">
                            <Label className="text-[#D4AF37] font-semibold">
                              Horário de Funcionamento
                            </Label>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div className="space-y-2">
                                <Label className="text-[#F5F5F5] text-sm">Início:</Label>
                                <Input
                                  type="time"
                                  value={workingHoursStart}
                                  onChange={(e) => setWorkingHoursStart(e.target.value)}
                                  className="bg-[#0B0B0B] border-[#D4AF37]/30 text-[#F5F5F5]"
                                />
                              </div>
                              <div className="space-y-2">
                                <Label className="text-[#F5F5F5] text-sm">Término:</Label>
                                <Input
                                  type="time"
                                  value={workingHoursEnd}
                                  onChange={(e) => setWorkingHoursEnd(e.target.value)}
                                  className="bg-[#0B0B0B] border-[#D4AF37]/30 text-[#F5F5F5]"
                                />
                              </div>
                            </div>
                          </div>

                          <div className="space-y-3">
                            <Label className="text-[#D4AF37] font-semibold">
                              Serviços e Preços (opcional)
                            </Label>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                              {serviceTypes.map((service) => (
                                <div key={service.id} className="flex items-center gap-2">
                                  <Label className="text-[#F5F5F5] min-w-[140px]">
                                    {service.name}:
                                  </Label>
                                  <Input
                                    value={selectedServices[service.id] || ""}
                                    onChange={(e) => setSelectedServices({
                                      ...selectedServices,
                                      [service.id]: e.target.value
                                    })}
                                    placeholder="R$ 0,00"
                                    type="number"
                                    step="0.01"
                                    className="bg-[#0B0B0B] border-[#D4AF37]/30 text-[#F5F5F5] placeholder:text-[#F5F5F5]/40"
                                  />
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                        
                        <Button
                          onClick={handleAddBarber}
                          className="w-full mt-4 bg-[#D4AF37] hover:bg-[#FFD700] text-[#0B0B0B] font-semibold"
                        >
                          <Plus className="w-4 h-4 mr-2" />
                          Adicionar Barbeiro
                        </Button>

                        {/* Seção de Remover Barbeiro */}
                        {getShopBarbers(shop.id).length > 0 && (
                          <div className="mt-6 pt-6 border-t border-[#D4AF37]/20">
                            <h5 className="text-lg font-bold text-[#D4AF37] mb-4">
                              Remover Barbeiro
                            </h5>
                            <div className="space-y-2">
                              {getShopBarbers(shop.id).map((barber) => (
                                <div key={barber.id} className="flex items-center justify-between bg-[#0B0B0B] p-3 rounded-lg">
                                  <div className="flex items-center gap-2">
                                    <User className="w-4 h-4 text-[#D4AF37]" />
                                    <span className="text-[#F5F5F5]">{barber.name}</span>
                                    <span className="text-xs text-[#F5F5F5]/60">({barber.specialty})</span>
                                  </div>
                                  
                                  {confirmDeleteBarber === barber.id ? (
                                    <div className="flex items-center gap-2 bg-red-600/20 p-2 rounded-lg">
                                      <span className="text-xs text-red-400 whitespace-nowrap">Confirmar?</span>
                                      <Button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleRemoveBarber(barber.id);
                                        }}
                                        size="sm"
                                        className="bg-red-600 hover:bg-red-700 text-white h-7 px-2"
                                      >
                                        Sim
                                      </Button>
                                      <Button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setConfirmDeleteBarber(null);
                                        }}
                                        size="sm"
                                        variant="ghost"
                                        className="text-[#F5F5F5] hover:bg-[#F5F5F5]/10 h-7 px-2"
                                      >
                                        Não
                                      </Button>
                                    </div>
                                  ) : (
                                    <Button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setConfirmDeleteBarber(barber.id);
                                      }}
                                      variant="ghost"
                                      size="sm"
                                      className="bg-red-600/20 hover:bg-red-600 text-red-400 hover:text-white transition-all"
                                    >
                                      <Trash2 className="w-4 h-4 mr-2" />
                                      Remover
                                    </Button>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {getShopBarbers(shop.id).length > 0 && (
                      <div className="mt-6 pt-6 border-t border-[#D4AF37]/20">
                        <h5 className="text-lg font-bold text-[#D4AF37] mb-4">
                          Barbeiros ({getShopBarbers(shop.id).length})
                        </h5>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {getShopBarbers(shop.id).map((barber) => {
                            const barberAppointments = getBarberAppointments(barber.id);
                            
                            return (
                              <Card key={barber.id} className="bg-[#0B0B0B] border-[#D4AF37]/20">
                                <div className="p-4">
                                  <div className="flex items-start justify-between mb-3">
                                    <div className="flex items-center gap-2">
                                      <div className="bg-gradient-to-br from-[#D4AF37] to-[#FFD700] p-2 rounded-full">
                                        <User className="w-4 h-4 text-[#0B0B0B]" />
                                      </div>
                                      <div>
                                        <h6 className="font-bold text-[#D4AF37]">{barber.name}</h6>
                                        <p className="text-xs text-[#F5F5F5]/60">{barber.specialty}</p>
                                        {barber.workingHours && (
                                          <p className="text-xs text-[#FFD700] flex items-center gap-1 mt-1">
                                            <Clock className="w-3 h-3" />
                                            {barber.workingHours.start} - {barber.workingHours.end}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  {barber.services && barber.services.length > 0 && (
                                    <div className="space-y-2 mb-4">
                                      <Label className="text-[#D4AF37] text-xs font-semibold">
                                        Serviços:
                                      </Label>
                                      {barber.services.map((service) => (
                                        <div key={service.id} className="flex items-center justify-between bg-[#1a1a1a] p-2 rounded">
                                          <span className="text-sm text-[#F5F5F5]/80">{service.name}</span>
                                          <div className="flex items-center gap-2">
                                            <span className="text-sm font-bold text-[#FFD700]">
                                              R$ {service.price.toFixed(2)}
                                            </span>
                                            <Dialog>
                                              <DialogTrigger asChild>
                                                <Button
                                                  variant="ghost"
                                                  size="sm"
                                                  className="h-6 w-6 p-0 text-[#D4AF37] hover:bg-[#D4AF37]/10"
                                                >
                                                  <DollarSign className="w-3 h-3" />
                                                </Button>
                                              </DialogTrigger>
                                              <DialogContent className="bg-[#1a1a1a] border-[#D4AF37]/30">
                                                <DialogHeader>
                                                  <DialogTitle className="text-[#D4AF37]">
                                                    Alterar Preço - {service.name}
                                                  </DialogTitle>
                                                </DialogHeader>
                                                <div className="space-y-4">
                                                  <Input
                                                    type="number"
                                                    step="0.01"
                                                    defaultValue={service.price}
                                                    placeholder="Novo preço"
                                                    className="bg-[#0B0B0B] border-[#D4AF37]/30 text-[#F5F5F5]"
                                                    onBlur={(e) => {
                                                      const newPrice = parseFloat(e.target.value);
                                                      if (newPrice > 0) {
                                                        handleUpdateServicePrice(barber.id, service.id, newPrice);
                                                      }
                                                    }}
                                                  />
                                                </div>
                                              </DialogContent>
                                            </Dialog>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  )}

                                  {/* Seção de Agendamentos */}
                                  <div className="pt-3 border-t border-[#D4AF37]/10">
                                    <div className="flex items-center justify-between mb-2">
                                      <Label className="text-[#D4AF37] text-xs font-semibold">
                                        Agendamentos:
                                      </Label>
                                      <span className="text-xs text-[#FFD700] font-bold">
                                        {barberAppointments.length} total
                                      </span>
                                    </div>
                                    
                                    {barberAppointments.length > 0 ? (
                                      <div className="space-y-2 max-h-48 overflow-y-auto">
                                        {barberAppointments.map((apt) => (
                                          <div key={apt.id} className="bg-[#1a1a1a] p-2 rounded text-xs">
                                            <div className="flex items-center justify-between mb-1">
                                              <span className="text-[#F5F5F5] font-semibold">{apt.clientName}</span>
                                              <span className="text-[#D4AF37]">{getServiceName(apt.serviceId)}</span>
                                            </div>
                                            <div className="flex items-center gap-3 text-[#F5F5F5]/60">
                                              <span className="flex items-center gap-1">
                                                <Calendar className="w-3 h-3" />
                                                {formatDate(apt.date)}
                                              </span>
                                              <span className="flex items-center gap-1">
                                                <Clock className="w-3 h-3" />
                                                {apt.time}
                                              </span>
                                            </div>
                                            <div className="text-[#F5F5F5]/50 mt-1">
                                              {apt.clientPhone}
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    ) : (
                                      <p className="text-xs text-[#F5F5F5]/40 text-center py-2">
                                        Nenhum agendamento
                                      </p>
                                    )}
                                  </div>
                                </div>
                              </Card>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}

          {barbershops.length === 0 && (
            <Card className="bg-[#1a1a1a] border-[#D4AF37]/30">
              <div className="p-12 text-center">
                <Store className="w-16 h-16 text-[#D4AF37]/30 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-[#D4AF37] mb-2">
                  Nenhuma barbearia cadastrada
                </h3>
                <p className="text-[#F5F5F5]/60">
                  Cadastre sua primeira barbearia acima para começar!
                </p>
              </div>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
