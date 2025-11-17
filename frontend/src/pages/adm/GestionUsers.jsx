import { useEffect, useState, useMemo } from "react";
import { FaEdit, FaTrash, FaPlus, FaSearch } from "react-icons/fa";
import dayjs from "dayjs";
import api from "../../config/axios"; 

export default function AdminPatients() {
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const perPage = 10;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    prenom: "",
    nom: "",
    telephone: "",
    email: "",
    password: "",
    sexe: "",
    date_naissance: "",
    adresse: "",
    commune: "",
    personne_urgence: "",
    langue_pref: "fr",
  });

  const [actionLoading, setActionLoading] = useState(false);

  // Charger les patients
  const fetchPatients = async () => {
    try {
      setLoading(true);
      setError("");
      const { data } = await api.get("/api/patients");
      setPatients(data);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem("token");
        window.location.href = "/login";
      } else {
        setError(err.response?.data?.error || err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatients();
  }, []);

  // Filtrage / pagination
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter((p) => {
      const name = `${p.prenom || ""} ${p.nom || ""}`.toLowerCase();
      return (
        name.includes(q) ||
        (p.email || "").toLowerCase().includes(q) ||
        (p.telephone || "").toLowerCase().includes(q) ||
        (p.adresse || "").toLowerCase().includes(q)
      );
    });
  }, [patients, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const paginated = filtered.slice((page - 1) * perPage, page * perPage);

  // Ouvrir modals
  const openCreate = () => {
    setEditing(null);
    setForm({
      prenom: "",
      nom: "",
      telephone: "",
      email: "",
      password: "",
      sexe: "",
      date_naissance: "",
      adresse: "",
      commune: "",
      personne_urgence: "",
      langue_pref: "fr",
    });
    setIsModalOpen(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      prenom: p.prenom || "",
      nom: p.nom || "",
      telephone: p.telephone || "",
      email: p.email || "",
      password: "",
      sexe: p.sexe || "",
      date_naissance: p.date_naissance || "",
      adresse: p.adresse || "",
      commune: p.commune || "",
      personne_urgence: p.personne_urgence || "",
      langue_pref: p.langue_pref || "fr",
    });
    setIsModalOpen(true);
  };

  // Créer ou modifier un patient
  const submitForm = async (e) => {
    e.preventDefault();
    setActionLoading(true);
    setError("");
    try {
      if (!form.telephone || !form.email) {
        throw new Error("Téléphone et email requis");
      }

      if (editing) {
        const payload = { ...form };
        if (!payload.password) delete payload.password;
        await api.put(`/api/patients/${editing.id_patient}`, payload);
      } else {
        const payload = { ...form, typecompte: "ROLE_PATIENT" };
        await api.post(`/api/patients`, payload);
      }

      await fetchPatients();
      setIsModalOpen(false);
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Supprimer un patient
  const handleDelete = async (id) => {
    if (!window.confirm("Confirmer suppression : cette action est irréversible.")) return;
    try {
      setActionLoading(true);
      await api.delete(`/api/patients/${id}`);
      await fetchPatients();
      alert("Patient supprimé avec succès");
    } catch (err) {
      setError(err.response?.data?.error || err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const formatDate = (d) => (d ? dayjs(d).format("DD/MM/YYYY") : "—");

  return (
    <div className="bg-white rounded-xl p-6 shadow-md">
      <div className="flex justify-between items-center mb-5">
        <h2 className="text-lg font-semibold">Gestion des patients</h2>
        <div className="flex gap-2 items-center">
          <div className="relative">
            <input
              type="text"
              placeholder="Rechercher (nom, email, téléphone, adresse)"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm pr-10"
            />
            <FaSearch className="absolute right-3 top-2.5 text-gray-400" />
          </div>
          <button
            onClick={openCreate}
            className="bg-blue-500 text-white px-3 py-2 rounded-xl hover:bg-blue-600 flex items-center gap-2"
          >
            <FaPlus />
            Nouveau patient
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
        </div>
      ) : error ? (
        <div className="text-red-600 mb-4">
          {error}
          <div className="mt-2">
            <button onClick={fetchPatients} className="bg-green-500 text-white px-3 py-1 rounded">
              Réessayer
            </button>
          </div>
        </div>
      ) : patients.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          <div className="text-lg mb-2">Aucun patient</div>
          <button onClick={openCreate} className="bg-blue-500 text-white px-4 py-2 rounded">
            Créer un patient
          </button>
        </div>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-100">
                <tr>
                  <th className="p-3">Patient</th>
                  <th className="p-3">Téléphone</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Commune</th>
                  <th className="p-3">Inscrit le</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginated.map((p) => (
                  <tr key={p.id_patient} className="border-t hover:bg-gray-50">
                    <td className="p-3">
                      <div>
                        <p className="font-medium">
                          {`${p.prenom || ""} ${p.nom || ""}`.trim() || "—"}
                        </p>
                        <p className="text-gray-500 text-xs">
                          {p.sexe ? `Sexe: ${p.sexe}` : ""}
                        </p>
                      </div>
                    </td>
                    <td className="p-3">{p.telephone || "—"}</td>
                    <td className="p-3">{p.email || "—"}</td>
                    <td className="p-3">{p.commune || p.adresse || "—"}</td>
                    <td className="p-3">{formatDate(p.cree_le)}</td>
                    <td className="p-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() => openEdit(p)}
                          className="text-blue-600 px-2 py-1 rounded hover:bg-blue-50 flex items-center gap-2"
                        >
                          <FaEdit /> Modifier
                        </button>
                        <button
                          onClick={() => handleDelete(p.id_patient)}
                          className="text-red-600 px-2 py-1 rounded hover:bg-red-50 flex items-center gap-2"
                        >
                          <FaTrash /> Supprimer
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-between items-center mt-4">
            <div className="text-sm text-gray-600">
              {filtered.length} résultat{filtered.length > 1 ? "s" : ""} — page {page}/{totalPages}
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="px-3 py-1 border rounded disabled:opacity-50"
              >
                Préc
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="px-3 py-1 border rounded disabled:opacity-50"
              >
                Suiv
              </button>
            </div>
          </div>
        </>
      )}

      {/* Modal Create/Edit */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => !actionLoading && setIsModalOpen(false)}
          />
          <form
            onSubmit={submitForm}
            className="relative bg-white rounded-xl shadow-lg w-full max-w-2xl p-6 z-10"
          >
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">
                {editing ? "Modifier patient" : "Nouveau patient"}
              </h3>
              <button
                type="button"
                onClick={() => !actionLoading && setIsModalOpen(false)}
                className="text-gray-500"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                value={form.prenom}
                onChange={(e) => setForm({ ...form, prenom: e.target.value })}
                placeholder="Prénom"
                className="px-3 py-2 rounded border"
              />
              <input
                value={form.nom}
                onChange={(e) => setForm({ ...form, nom: e.target.value })}
                placeholder="Nom"
                className="px-3 py-2 rounded border"
              />
              <input
                value={form.telephone}
                onChange={(e) => setForm({ ...form, telephone: e.target.value })}
                placeholder="Téléphone"
                className="px-3 py-2 rounded border"
              />
              <input
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="Email"
                className="px-3 py-2 rounded border md:col-span-2"
              />
              <input
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={
                  editing
                    ? "Laisser vide pour garder le mot de passe"
                    : "Mot de passe"
                }
                type="password"
                className="px-3 py-2 rounded border"
              />
              <select
                value={form.sexe}
                onChange={(e) => setForm({ ...form, sexe: e.target.value })}
                className="px-3 py-2 rounded border"
              >
                <option value="">Sexe</option>
                <option value="M">M</option>
                <option value="F">F</option>
              </select>
              <input
                value={form.date_naissance || ""}
                onChange={(e) =>
                  setForm({ ...form, date_naissance: e.target.value })
                }
                type="date"
                className="px-3 py-2 rounded border"
              />
              <input
                value={form.adresse}
                onChange={(e) => setForm({ ...form, adresse: e.target.value })}
                placeholder="Adresse"
                className="px-3 py-2 rounded border md:col-span-2"
              />
              <input
                value={form.commune}
                onChange={(e) => setForm({ ...form, commune: e.target.value })}
                placeholder="Commune"
                className="px-3 py-2 rounded border"
              />
              <input
                value={form.personne_urgence}
                onChange={(e) =>
                  setForm({ ...form, personne_urgence: e.target.value })
                }
                placeholder="Personne d'urgence"
                className="px-3 py-2 rounded border md:col-span-2"
              />
              <select
                value={form.langue_pref}
                onChange={(e) =>
                  setForm({ ...form, langue_pref: e.target.value })
                }
                className="px-3 py-2 rounded border"
              >
                <option value="fr">Français</option>
                <option value="en">English</option>
              </select>
            </div>

            <div className="flex justify-end gap-2 mt-5">
              <button
                type="button"
                onClick={() => !actionLoading && setIsModalOpen(false)}
                className="px-4 py-2 rounded border"
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-4 py-2 rounded bg-blue-600 text-white"
              >
                {actionLoading
                  ? "En cours..."
                  : editing
                  ? "Enregistrer"
                  : "Créer"}
              </button>
            </div>

            {error && <div className="text-red-600 mt-3">{error}</div>}
          </form>
        </div>
      )}
    </div>
  );
}
