export const INDIAN_NAMES = [
  "Aarav Sharma",
  "Priya Verma",
  "Rohan Gupta",
  "Ananya Iyer",
  "Kabir Malhotra",
  "Sneha Nair",
  "Vikram Singh",
  "Meera Joshi",
  "Siddharth Kulkarni",
  "Pooja Deshmukh",
  "Arjun Mehta",
  "Kavya Reddy",
  "Nikhil Agarwal",
  "Divya Menon",
  "Karan Kapoor",
  "Ritu Chauhan",
  "Aditya Bansal",
  "Neha Saxena",
  "Pratik Pawar",
  "Tanvi Jha",
  "Lakshya Bedi",
  "Raghav Suri",
  "Muskan Kaur",
  "Mira Chawla",
  "Nirod Kumar",
  "Sandeep Verma",
  "Gagandeep Gill",
  "Navdeep Singh",
  "Amrita Kaur",
  "Asif Khan",
  "Zoya Sheikh",
  "Harshvardhan Rao",
  "Ishita Roy",
  "Manish Tiwari",
  "Shruti Kulkarni",
  "Varun Bhatia",
  "Pallavi Joshi",
  "Deepak Mishra",
  "Swati Pandey",
  "Yashwant Patil",
  "Komal Thakur",
  "Abhishek Dubey",
  "Nandini Bose",
  "Rajeshwar Rao",
  "Simran Kaur",
  "Tushar Gokhale",
  "Bhavna Shah",
  "Gaurav Sinha",
  "Sakshi Tripathi",
  "Vivek Choudhary",
  "Aarti Deshpande",
  "Saurabh Jain",
  "Preeti Sharma",
  "Ankur Srivastava",
  "Monika Yadav",
  "Kartik Nair",
  "Rashi Mittal",
  "Devansh Khanna",
  "Payal Chauhan",
  "Mohit Saini",
] as const;

/**
 * Picks a realistic Indian name that has not appeared in the provided recent names list.
 * With 60 names and a 40-order lookback window, a name will not repeat for at least 40+ orders.
 */
export function pickUniqueIndianName(recentNames: (string | null | undefined)[]): string {
  const used = new Set(
    recentNames
      .filter((n): n is string => Boolean(n && n.trim()))
      .map((n) => n.trim().toLowerCase())
  );
  const available = INDIAN_NAMES.filter((name) => !used.has(name.toLowerCase()));
  const pool = available.length > 0 ? available : INDIAN_NAMES;
  return pool[Math.floor(Math.random() * pool.length)];
}
