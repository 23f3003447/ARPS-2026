import { useNavigate } from "react-router-dom";

// /visa
const VisaDashboard = () => {
  const navigate = useNavigate();

  const teamMembers = [
    {
      id: 1,
      name: "Rahul Sharma",
      total: 120,
      approved: 80,
      pending: 40,
    },
    {
      id: 2,
      name: "Amit Patel",
      total: 90,
      approved: 60,
      pending: 30,
    },
  ];

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-6">Visa Team</h1>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {teamMembers.map((member) => (
          <div
            key={member.id}
            onClick={() => navigate(`/visa/team/${member.id}`)}
            className="bg-white p-6 rounded-xl shadow hover:shadow-lg cursor-pointer transition"
          >
            <h2 className="text-lg font-bold">{member.name}</h2>

            <div className="mt-4 grid grid-cols-3 text-center">
              <div>
                <p className="font-bold">{member.total}</p>
                <p className="text-xs">Total</p>
              </div>
              <div>
                <p className="font-bold text-green-600">{member.approved}</p>
                <p className="text-xs">Approved</p>
              </div>
              <div>
                <p className="font-bold text-orange-600">{member.pending}</p>
                <p className="text-xs">Pending</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
export default VisaDashboard;
