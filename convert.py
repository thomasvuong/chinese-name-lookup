import json

# Function to process the input file and generate the JSON output
def convert_to_json(input_file, output_file):
    # Initialize an empty dictionary to store the JSON data
    data = {}

    # Read the input file line by line
    with open(input_file, 'r', encoding='utf-8') as f:
        for line in f:
            # Strip leading/trailing whitespace and skip empty lines
            line = line.strip()
            if not line:
                continue

            # Split the line into Vietnamese names, hanviet, and pinyin
            parts = line.split()
            vietnamese_names = parts[0].split('/')  # Handle names like "Hoàng/Huỳnh"
            hanviet = parts[1]
            pinyin = parts[2]

            # Add each Vietnamese name to the JSON data
            for name in vietnamese_names:
                data[name.upper()] = {
                    "hanviet": hanviet,
                    "pinyin": pinyin
                }

    # Write the JSON data to the output file
    with open(output_file, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=4)

# Example usage
input_file = 'input.txt'  # Replace with your input file path
output_file = 'output.json'  # Replace with your desired output file path
convert_to_json(input_file, output_file)
