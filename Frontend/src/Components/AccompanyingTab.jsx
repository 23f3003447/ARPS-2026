import React from "react";
import { Users, Plus, Trash2 } from "lucide-react";

const AccompanyingTab = ({
  formData,
  setFormData,
  handleInputChange,
  errors,
}) => {
  // Logic to add a new person object to the array [cite: 42]
  const addPerson = () => {
    setFormData((prev) => ({
      ...prev,
      accompanyingPersons: [
        ...prev.accompanyingPersons,
        { name: "", relation: "", age: "", passportNo: "", expiry: "" },
      ],
    }));
  };

  // Logic to remove a specific person from the array
  const removePerson = (index) => {
    const list = [...formData.accompanyingPersons];
    list.splice(index, 1);
    setFormData((prev) => ({ ...prev, accompanyingPersons: list }));
  };

  const updatePerson = (index, field, value) => {
    const list = [...formData.accompanyingPersons];
    list[index][field] = value;
    setFormData((prev) => ({ ...prev, accompanyingPersons: list }));
  };

  return (
    <div className="space-y-6 animate-in fade-in">
      <div className="flex justify-between items-center border-b pb-4">
        <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <Users className="text-indigo-600" /> 5. Accompanying Person(s)
        </h2>
        <select
          name="hasAccompanying"
          value={formData.hasAccompanying}
          onChange={handleInputChange}
          className="rounded-lg border-slate-200 text-sm font-bold p-2 bg-slate-50"
        >
          <option value="No">No Accompanying</option>
          <option value="Yes">Yes, Traveling with others</option>
        </select>
      </div>

      {formData.hasAccompanying === "Yes" && (
        <div className="space-y-4">
          {formData.accompanyingPersons.map((person, index) => (
            <div
              key={index}
              className="p-6 border border-slate-200 rounded-2xl bg-slate-50 relative group"
            >
              <button
                type="button"
                onClick={() => removePerson(index)}
                className="absolute top-4 right-4 text-slate-300 hover:text-red-500 transition-colors"
              >
                <Trash2 className="w-5 h-5" />
              </button>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase">
                    Name *
                  </label>
                  <input
                    value={person.name}
                    onChange={(e) =>
                      updatePerson(index, "name", e.target.value)
                    }
                    className="w-full border p-2 rounded-lg mt-1"
                    placeholder="Full Name"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase">
                    Relation *
                  </label>
                  <input
                    value={person.relation}
                    onChange={(e) =>
                      updatePerson(index, "relation", e.target.value)
                    }
                    className="w-full border p-2 rounded-lg mt-1"
                    placeholder="e.g. Spouse"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-500 uppercase">
                    Age *
                  </label>
                  <input
                    type="number"
                    value={person.age}
                    onChange={(e) => updatePerson(index, "age", e.target.value)}
                    className="w-full border p-2 rounded-lg mt-1"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                <input
                  placeholder="Passport No *"
                  value={person.passportNo}
                  onChange={(e) =>
                    updatePerson(index, "passportNo", e.target.value)
                  }
                  className="w-full border p-2 rounded-lg"
                />
                <div className="flex flex-col">
                  <label className="text-[10px] font-bold text-slate-400">
                    PASSPORT EXPIRY *
                  </label>
                  <input
                    type="date"
                    value={person.expiry}
                    onChange={(e) =>
                      updatePerson(index, "expiry", e.target.value)
                    }
                    className="w-full border p-2 rounded-lg"
                  />
                </div>
              </div>
            </div>
          ))}

          <button
            type="button"
            onClick={addPerson}
            className="w-full py-4 border-2 border-dashed border-indigo-200 rounded-2xl text-indigo-600 font-bold hover:bg-indigo-50 flex items-center justify-center transition-all"
          >
            <Plus className="w-5 h-5 mr-2" /> Add Accompanying Person [cite: 42]
          </button>
        </div>
      )}
    </div>
  );
};

export default AccompanyingTab;
